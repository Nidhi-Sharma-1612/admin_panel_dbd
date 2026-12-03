import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections } from "./schema";

// Adds the new eyebrow/primaryLabel/secondaryLabel fields to the home page's
// existing "cta" section, without touching its current heading (in case it
// was already edited) or any other section/page.

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found.");

  const [row] = await db
    .select()
    .from(pageSections)
    .where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, "home"), eq(pageSections.sectionKey, "cta")))
    .limit(1);
  if (!row) throw new Error("home/cta section not found — run seed-clem-home.ts first.");

  const content = row.content as Record<string, unknown>;
  const merged = {
    eyebrow: content.eyebrow ?? "Reserve your stay",
    heading: content.heading ?? "Your suite on Main Street is *waiting.*",
    primaryLabel: content.primaryLabel ?? "Book direct",
    secondaryLabel: content.secondaryLabel ?? "Ask a question",
  };

  await db
    .update(pageSections)
    .set({ content: merged })
    .where(eq(pageSections.id, row.id));

  console.log("Updated home/cta section for Historic George Hotel:", merged);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
