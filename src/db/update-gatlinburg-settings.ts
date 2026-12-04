import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { sites, siteSettings } from "./schema";

// Fills in the known, real site-settings fields for Gatlinburg Adventure
// Cabins (client: Kendra's second project) from the frontend's data/site.ts,
// so the admin panel's Settings page isn't blank. Only fills fields that are
// currently empty — never overwrites anything already edited in the admin
// panel. Fields with no known real value (WhatsApp, logo — the site uses a
// text + icon brand mark, not an image logo — social links, response-time
// note) are deliberately left empty rather than fabricated.

const KNOWN: Record<string, string> = {
  siteName: "Gatlinburg Adventure Cabins",
  phone: "865-686-8200",
  email: "stay@agatlinburgcabin.com",
  address: "1717 Locust Ridge Rd, Sevierville, TN 37876",
  footerTagline: "Twelve rustic cabins on a 30-acre river preserve in the Smokies, designed and built for nature and romance.",
  copyrightName: "Gatlinburg Adventure Cabins",
};

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "agatlinburgcabin")).limit(1);
  if (!site) throw new Error("Site 'agatlinburgcabin' not found.");

  const [existing] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, site.id)).limit(1);

  if (!existing) {
    await db.insert(siteSettings).values({
      siteId: site.id,
      siteName: KNOWN.siteName,
      phone: KNOWN.phone,
      email: KNOWN.email,
      address: KNOWN.address,
      footerTagline: KNOWN.footerTagline,
      copyrightName: KNOWN.copyrightName,
    });
    console.log(`Created settings for ${site.name} with known values:`, KNOWN);
    process.exit(0);
  }

  const patch: Partial<typeof existing> = {};
  for (const [key, value] of Object.entries(KNOWN)) {
    const current = existing[key as keyof typeof existing];
    if (!current || (typeof current === "string" && !current.trim())) {
      (patch as Record<string, string>)[key] = value;
    }
  }

  if (Object.keys(patch).length === 0) {
    console.log(`Nothing to fill for ${site.name} — every known field is already set.`);
  } else {
    await db.update(siteSettings).set(patch).where(eq(siteSettings.siteId, site.id));
    console.log(`Filled empty settings for ${site.name}:`, patch);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
