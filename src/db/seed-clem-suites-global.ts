import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections } from "./schema";

// Seeds the "suites" and "global" pages for Historic George Hotel (client:
// Clem) with the copy currently hardcoded in the frontend, so those pages
// show up with real content instead of "0 editable sections". Scoped to
// only these two page slugs — never touches "home" or anything else.

const SUITES_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Our rooms",
    title: "Find your *suite.*",
    intro: "A collection of boutique suites designed for relaxation and convenience — modern comfort and stylish décor, made for unwinding after a day exploring Klamath Falls.",
    features: [
      "Comfortable beds",
      "Private bathrooms",
      "Kitchen or kitchenette",
      "Free high-speed WiFi",
      "Air conditioning",
      "Washer & dryer in select units",
      "Spacious living areas",
    ],
  },
  cta: {
    heading: "Weekend away, work trip or a *longer* stay.",
  },
};

const GLOBAL_SECTIONS: Record<string, Record<string, unknown>> = {
  navbar: {
    bookLabel: "Book Direct",
  },
};

async function seedPage(siteId: string, pageSlug: string, sections: Record<string, Record<string, unknown>>) {
  await db.delete(pageSections).where(and(eq(pageSections.siteId, siteId), eq(pageSections.pageSlug, pageSlug)));
  const rows = Object.entries(sections).map(([sectionKey, content], order) => ({
    siteId,
    pageSlug,
    sectionKey,
    order,
    content,
  }));
  await db.insert(pageSections).values(rows);
  console.log(`Seeded page '${pageSlug}' (${rows.length} sections).`);
}

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found — run create-site-clem.ts first.");

  await seedPage(site.id, "suites", SUITES_SECTIONS);
  await seedPage(site.id, "global", GLOBAL_SECTIONS);

  console.log(`Done for ${site.name}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
