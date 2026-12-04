import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections, articles } from "./schema";

// One-off, idempotent fix for Gatlinburg Adventure Cabins (client: Kendra's
// second project): `create-site-gatlinburg.ts` originally seeded image
// fields as root-relative paths (e.g. "/images/property/01.jpg"), copied
// straight from the frontend's hardcoded defaults. Those resolve fine on the
// live site (same-origin), but break in the admin panel's own image preview,
// which renders from the admin panel's origin, not the frontend's.
//
// This rewrites any already-seeded "/images/..." string to the equivalent
// absolute https://kendra.weblaucher.com/images/... URL, recursively through
// pageSections.content (including inside arrays/objects, e.g. ObjectListField
// items), and in articles.coverImage. Every other value — including any
// edits already made in the admin panel — is left untouched. Safe to re-run:
// once a value is absolute, the pattern no longer matches it.

const SITE_SLUG = "agatlinburgcabin";
const FRONTEND_ORIGIN = "https://kendra.weblaucher.com";
const RELATIVE_IMAGE_PATH = /^\/images\//;

function fixValue(value: unknown): { value: unknown; changed: boolean } {
  if (typeof value === "string") {
    if (RELATIVE_IMAGE_PATH.test(value)) {
      return { value: `${FRONTEND_ORIGIN}${value}`, changed: true };
    }
    return { value, changed: false };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const fixed = fixValue(item);
      if (fixed.changed) changed = true;
      return fixed.value;
    });
    return { value: changed ? next : value, changed };
  }
  if (value && typeof value === "object") {
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const fixed = fixValue(v);
      if (fixed.changed) changed = true;
      next[k] = fixed.value;
    }
    return { value: changed ? next : value, changed };
  }
  return { value, changed: false };
}

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, SITE_SLUG)).limit(1);
  if (!site) throw new Error(`Site '${SITE_SLUG}' not found.`);

  const sections = await db.select().from(pageSections).where(eq(pageSections.siteId, site.id));
  let sectionsFixed = 0;
  for (const section of sections) {
    const { value, changed } = fixValue(section.content);
    if (changed) {
      await db.update(pageSections).set({ content: value as Record<string, unknown> }).where(eq(pageSections.id, section.id));
      sectionsFixed++;
      console.log(`Fixed ${section.pageSlug}/${section.sectionKey}`);
    }
  }

  const siteArticles = await db.select().from(articles).where(eq(articles.siteId, site.id));
  let articlesFixed = 0;
  for (const article of siteArticles) {
    const patch: { coverImage?: string; heroImage?: string } = {};
    if (article.coverImage && RELATIVE_IMAGE_PATH.test(article.coverImage)) {
      patch.coverImage = `${FRONTEND_ORIGIN}${article.coverImage}`;
    }
    if (article.heroImage && RELATIVE_IMAGE_PATH.test(article.heroImage)) {
      patch.heroImage = `${FRONTEND_ORIGIN}${article.heroImage}`;
    }
    if (Object.keys(patch).length > 0) {
      await db.update(articles).set(patch).where(eq(articles.id, article.id));
      articlesFixed++;
      console.log(`Fixed article image(s): ${article.slug}`);
    }
  }

  console.log(`Done. Fixed ${sectionsFixed} section(s) and ${articlesFixed} article(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
