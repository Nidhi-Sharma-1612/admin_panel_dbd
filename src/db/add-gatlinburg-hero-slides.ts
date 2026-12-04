import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections } from "./schema";

// create-site-gatlinburg.ts only inserts a pageSections row when
// (pageSlug, sectionKey) doesn't already exist — so adding a new "slides"
// field to the home/hero seed content didn't retroactively reach the row
// created by the first run. This one-off patch adds it directly, only if
// it's still missing (never overwrites an edit already made in the admin).

const SITE_SLUG = "agatlinburgcabin";
const DEFAULT_SLIDES = [
  { image: "https://kendra.weblaucher.com/images/property/01.jpg", alt: "Aerial view of a cabin among red and gold fall trees" },
  { image: "https://kendra.weblaucher.com/images/mountain-laurel/01.jpg", alt: "Mountain Laurel log cabin in fall color" },
  { image: "https://kendra.weblaucher.com/images/property/03.jpg", alt: "The river in fall, gold trees reflected in still water" },
  { image: "https://kendra.weblaucher.com/images/mountain-mint/02.jpg", alt: "Rocking chairs before a stone fireplace" },
];

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, SITE_SLUG)).limit(1);
  if (!site) throw new Error(`Site '${SITE_SLUG}' not found.`);

  const [section] = await db
    .select()
    .from(pageSections)
    .where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, "home"), eq(pageSections.sectionKey, "hero")))
    .limit(1);
  if (!section) throw new Error("home/hero section not found — run create-site-gatlinburg.ts first.");

  if (section.content.slides) {
    console.log("home/hero already has a slides field — nothing to do.");
    process.exit(0);
  }

  await db
    .update(pageSections)
    .set({ content: { ...section.content, slides: DEFAULT_SLIDES } })
    .where(eq(pageSections.id, section.id));
  console.log("Added slides to home/hero.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
