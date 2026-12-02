import "dotenv/config";
import { readFileSync } from "fs";
import { join } from "path";
import { and, eq, sql } from "drizzle-orm";
import { db } from "./index";
import { sites, pages, pageSections } from "./schema";

// Adds the "video-tours" page to the kevin site, without touching any of
// its existing pages or their content. Safe to re-run: the page is upserted
// by (siteId, slug), and only this script's own pageSlug is cleared before
// re-inserting its sections — every other kevin page is never read from or
// written to.
const SLUG = "video-tours";

type SeedFile = {
  site: string;
  page: string;
  sections: Record<string, Record<string, unknown>>;
};

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "kevin")).limit(1);
  if (!site) throw new Error("Site 'kevin' not found — run db:seed first.");

  const seedPath = join(__dirname, "video-tours-seed.json");
  const seed: SeedFile = JSON.parse(readFileSync(seedPath, "utf-8"));
  if (seed.site !== "kevin") throw new Error(`Seed file is for site '${seed.site}', not 'kevin'.`);
  if (seed.page !== SLUG) throw new Error(`Seed file is for page '${seed.page}', not '${SLUG}'.`);

  // Upsert the single page entry only — every other page (home, properties,
  // contact, booking-success, booking-cancel, global, partners-fr/es/en) is
  // never touched.
  await db
    .insert(pages)
    .values([{ siteId: site.id, slug: SLUG, title: "Video tours", icon: "video", order: 9 }])
    .onConflictDoUpdate({
      target: [pages.siteId, pages.slug],
      set: { title: sql`excluded.title`, icon: sql`excluded.icon`, order: sql`excluded."order"` },
    });

  // Clear only this page's sections before re-inserting — scoped with an
  // explicit pageSlug filter so no other page's sections can ever be
  // touched, even by mistake.
  await db.delete(pageSections).where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, SLUG)));

  const rows: (typeof pageSections.$inferInsert)[] = Object.entries(seed.sections).map(
    ([sectionKey, content], order) => ({ siteId: site.id, pageSlug: SLUG, sectionKey, order, content }),
  );
  await db.insert(pageSections).values(rows);

  console.log(`Seeded page '${SLUG}' (${rows.length} sections) for ${site.name}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
