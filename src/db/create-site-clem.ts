import "dotenv/config";
import { randomBytes } from "crypto";
import { appendFileSync, readFileSync } from "fs";
import { join } from "path";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { sites, users, userSites, apiKeys, pages } from "./schema";

// Appends the CMS env vars straight into the frontend's .env.local instead of
// printing the key anywhere — same secret-handling approach used for this
// project's other sites.
const FRONTEND_ENV_LOCAL = join(__dirname, "../../../historicgeorgehotel/.env.local");
const ADMIN_PANEL_API_URL = "https://admin.weblaucher.com";

// One-off onboarding script for the Historic George Hotel site (client: Clem),
// following the same pattern as every other site in this project. Safe to
// re-run: every insert is onConflictDoNothing/onConflictDoUpdate.

const SITE_SLUG = "clem";
const DEFAULT_PAGES = [
  { slug: "home", title: "Home", icon: "home" },
  { slug: "suites", title: "Suites", icon: "building" },
  { slug: "global", title: "Global (Navbar & Footer)", icon: "globe" },
];

async function main() {
  const [site] = await db
    .insert(sites)
    .values({
      slug: SITE_SLUG,
      name: "Historic George Hotel",
      domain: "historicgeorgehotel.com",
      frontendUrl: "https://clem.weblaucher.com",
    })
    .onConflictDoNothing()
    .returning();

  const existingSite = site ?? (await db.select().from(sites).where(eq(sites.slug, SITE_SLUG)).limit(1))[0];
  if (!existingSite) throw new Error("Could not create or find site.");

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@designbydial.com";
  const [user] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (user) {
    await db.insert(userSites).values({ userId: user.id, siteId: existingSite.id }).onConflictDoNothing();
  }

  await db
    .insert(pages)
    .values(DEFAULT_PAGES.map((p) => ({ ...p, siteId: existingSite.id })))
    .onConflictDoNothing();

  const [existingKey] = await db.select().from(apiKeys).where(eq(apiKeys.siteId, existingSite.id)).limit(1);
  if (!existingKey) {
    const key = randomBytes(24).toString("base64url");
    await db.insert(apiKeys).values({ siteId: existingSite.id, key, label: "frontend" });

    const existingEnv = (() => {
      try {
        return readFileSync(FRONTEND_ENV_LOCAL, "utf-8");
      } catch {
        return "";
      }
    })();
    if (!existingEnv.includes("ADMIN_PANEL_API_URL")) {
      appendFileSync(
        FRONTEND_ENV_LOCAL,
        `\n# Design by Dial admin panel (CMS for editable site content). Site slug: ${existingSite.slug}.\nADMIN_PANEL_API_URL=${ADMIN_PANEL_API_URL}\nADMIN_PANEL_API_KEY=${key}\n`,
      );
      console.log(`Created site '${existingSite.slug}' (${existingSite.name}) with a new API key, written to historicgeorgehotel/.env.local.`);
    } else {
      console.log(`Created site '${existingSite.slug}' (${existingSite.name}) with a new API key, but historicgeorgehotel/.env.local already has ADMIN_PANEL_API_URL — not overwriting. Set ADMIN_PANEL_API_KEY there manually.`);
    }
  } else {
    console.log(`Site '${existingSite.slug}' already has an API key (label: ${existingKey.label ?? "none"}) — not creating another.`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
