import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections, siteSettings } from "./schema";

// Adds "image" (or "images"/"items" with an image field) to every
// hero/background section across Historic George Hotel's pages, using the
// exact photo already live on the site as the default — and prefills the
// site settings logo. Merges onto existing section content without
// clobbering any text fields already edited; only fills in image keys that
// are still missing. Safe to re-run.

const S3 = "https://hostaway-platform.s3.us-west-2.amazonaws.com/listing/124190";
const photo = (path: string) => `${S3}-${path}`;

// Real photo URLs copied from lib/photos.ts in the frontend.
const PHOTOS = {
  street: photo("394621-giIS0SPpJB2OB-Jo--zGYmCjwUJhZLrJdwkSWBTPw45Q-682fd0ce9edc2"),
  entrance: photo("376973-Wfjqb9t3E0n8lB3q963WdeeZxI--q4JO2kUhuI4MpbxE-67ec82e1c477f"),
  living202: photo("588012-oYSDgTd78UA9XNS0cgars9cEFqRKXdrQsC0plYCbxeI-6a993136669f2"),
  bedroom202: photo("588012-b1hOBouzdunj5iYJHqYmHj9RUq9MGYwfh8BsPZVFYS4-6a9937d225e46"),
  living304: photo("309514-q--G5OexBRyABXaVJdyAbC3IXOlAJ0vVxoo0PlJGiOC4-66ea08a1c3a0b"),
  living312: photo("326120-bF16PrZDScxVO--TXd7qO4djnMNSx--uqe26oHarABS7c-6ae7b0e77a9d8"),
  living210: photo("418435-6SjYeg38cXp4rDRPS2KCE6rogBPIuFFnn--3hTuluI3A-68d6e8c85056f"),
  living316: photo("309145-MCCCzLPFf1MgzSDNYoAkhtVafqYqhRC1MLWaG3Cfo--g-66e92d1c65509"),
  bedroom316: photo("309145-lNfDNqQwHLb4lo6Bu87--lnJTv-sHNDzdO-58qsaQGHA-66e92d1a05c0a"),
  living203: photo("376973-TYevrPbew350GCtJ3-P96HWc6icqjKgJHz73k8x5tpE-67eb2ebe188c2"),
  tile203: photo("376973-2k6KXroeYfrDaL7lbU1ZVht12zyhNB26cFDcKGwS--FM-67eb2ebb56474"),
  bedroom208: photo("394621-qoTYIg77WL84rawwADxWNMmIG5f9R1SLpSfO5Lnjqv8-682fd0f299ea8"),
  living322: photo("575595-StUsBc5HkF-d-jbwUBxrviCpUYHT0antOUB0uP9S714-6a6a7f0e0efb1"),
  dusk202: photo("588012-j0SM0jhDUJOx0FxyVoLx0DPJnnB3ZYvD2dj-wvvFBNg-6a99312e95825"),
  sunset304: photo("309514-drIbvbouwYTSZPVE0-EgVWsmgueBO32rLkGTOLG--kzk-66e9f4764015a"),
  duskWide202: photo("588012-iDqo7jtqTNNJ0U--tJEvP--OPa7cDEzhGnA9Lh7JRlo1Y-6a99312ccfd12"),
  mural311: photo("583834-E--jhQDjWvCA-bl8udvrfKClLMVOgK20VetDLaMTvHPU-6a8b74ba84ba7"),
  street216: photo("440835-QIWB2gmuaB-vNmQDhHXoT-Y3iaEBV9rVt5dbGI3QRn0-68e6fd00583cf"),
};

type ImagePatch = { pageSlug: string; sectionKey: string; patch: Record<string, unknown> };

const PATCHES: ImagePatch[] = [
  {
    pageSlug: "home",
    sectionKey: "hero",
    patch: {
      slides: [
        { image: PHOTOS.street, alt: "Historic George Hotel, street view" },
        { image: PHOTOS.living202, alt: "Suite 202 living area" },
        { image: PHOTOS.living304, alt: "Suite 304 living area" },
        { image: PHOTOS.living316, alt: "Suite 316 living area" },
      ],
    },
  },
  { pageSlug: "home", sectionKey: "intro", patch: { image: PHOTOS.entrance } },
  { pageSlug: "home", sectionKey: "cta", patch: { image: PHOTOS.bedroom202 } },

  { pageSlug: "about", sectionKey: "hero", patch: { image: PHOTOS.entrance } },
  { pageSlug: "about", sectionKey: "ourStory", patch: { image: PHOTOS.street } },
  {
    pageSlug: "about",
    sectionKey: "details",
    patch: {
      items: [
        { image: PHOTOS.living203, caption: "Suite 203 · Mid-century living" },
        { image: PHOTOS.tile203, caption: "Suite 203 · Hexagon tile" },
        { image: PHOTOS.bedroom316, caption: "Suite 316 · Warm-lit bedroom" },
      ],
    },
  },
  { pageSlug: "about", sectionKey: "cta", patch: { image: PHOTOS.bedroom202 } },

  { pageSlug: "contact", sectionKey: "hero", patch: { image: PHOTOS.living210 } },

  { pageSlug: "explore", sectionKey: "hero", patch: { image: PHOTOS.dusk202 } },
  {
    pageSlug: "explore",
    sectionKey: "scenes",
    patch: {
      items: [
        { image: PHOTOS.sunset304, caption: "Sunset over the mountains" },
        { image: PHOTOS.mural311, caption: "The Klamath Falls mural" },
        { image: PHOTOS.street216, caption: "Downtown streets" },
        { image: PHOTOS.duskWide202, caption: "Klamath Falls at dusk" },
      ],
    },
  },
  { pageSlug: "explore", sectionKey: "cta", patch: { image: PHOTOS.living322 } },

  { pageSlug: "gallery", sectionKey: "hero", patch: { image: PHOTOS.living203 } },
  { pageSlug: "gallery", sectionKey: "cta", patch: { image: PHOTOS.living316 } },

  { pageSlug: "suites", sectionKey: "hero", patch: { image: PHOTOS.living312 } },
  { pageSlug: "suites", sectionKey: "cta", patch: { image: PHOTOS.bedroom316 } },

  { pageSlug: "policies", sectionKey: "hero", patch: { image: PHOTOS.bedroom208 } },
];

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found.");

  for (const { pageSlug, sectionKey, patch } of PATCHES) {
    const [row] = await db
      .select()
      .from(pageSections)
      .where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, pageSlug), eq(pageSections.sectionKey, sectionKey)))
      .limit(1);
    if (!row) {
      console.log(`Skipped ${pageSlug}/${sectionKey} — section not found (run the page's seed script first).`);
      continue;
    }
    const content = row.content as Record<string, unknown>;
    // Only fill keys that are missing/empty — never clobber something already edited.
    const merged = { ...content };
    for (const [key, value] of Object.entries(patch)) {
      const current = merged[key];
      const isEmpty = current === undefined || current === null || current === "" || (Array.isArray(current) && current.length === 0);
      if (isEmpty) merged[key] = value;
    }
    await db.update(pageSections).set({ content: merged }).where(eq(pageSections.id, row.id));
    console.log(`Updated ${pageSlug}/${sectionKey}.`);
  }

  // Prefill the logo in site settings, only if not already set.
  const [settings] = await db.select().from(siteSettings).where(eq(siteSettings.siteId, site.id)).limit(1);
  // Absolute URL (not a root-relative path) since this is previewed from the
  // admin panel's own origin, not the frontend's. Uses the live staging
  // domain (clem.weblaucher.com) rather than the eventual historicgeorgehotel.com,
  // since that's what's actually serving the asset today.
  const logoUrl = "https://clem.weblaucher.com/images/logo-dark.png";
  if (!settings) {
    await db.insert(siteSettings).values({ siteId: site.id, logoUrl });
    console.log("Created settings with logo.");
  } else if (!settings.logoUrl) {
    await db.update(siteSettings).set({ logoUrl }).where(eq(siteSettings.siteId, site.id));
    console.log("Filled empty logo field.");
  } else {
    console.log("Logo already set — left untouched.");
  }

  console.log(`Done for ${site.name}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
