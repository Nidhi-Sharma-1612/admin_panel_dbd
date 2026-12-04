import "dotenv/config";
import { and, eq, sql } from "drizzle-orm";
import { db } from "./index";
import { sites, pages, pageSections } from "./schema";

// Seeds About, Contact, Explore, Gallery and Policies for Historic George
// Hotel (client: Clem) with the copy currently hardcoded in the frontend.
// Scoped to only these five page slugs — never touches "home", "suites" or
// "global".

const PAGE_DEFS: { slug: string; title: string; icon: string; order: number }[] = [
  { slug: "about", title: "About / Our Story", icon: "book-open", order: 1 },
  { slug: "contact", title: "Contact", icon: "phone", order: 2 },
  { slug: "explore", title: "Explore Klamath Falls", icon: "map-pin", order: 3 },
  { slug: "gallery", title: "Gallery", icon: "image", order: 4 },
  { slug: "policies", title: "House Policies", icon: "shield", order: 5 },
];

const ABOUT_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "About Historic George Hotel",
    title: "Where history *checks* in.",
    intro: "A restored 1930s building in downtown Klamath Falls, reimagined as boutique suites for today's travellers.",
  },
  boutiqueStay: {
    eyebrow: "A boutique stay",
    heading: "A boutique accommodation in the *heart* of downtown Klamath Falls, Oregon.",
    paragraphs: [
      "Our property blends historic architecture with modern design, creating a unique place for travelers to stay while exploring the natural beauty of Southern Oregon.",
      "Each suite has been thoughtfully curated to offer comfort, convenience, and style, providing guests with a relaxing experience from check-in to check-out.",
    ],
  },
  ourStory: {
    eyebrow: "Our story",
    heading: "Celebrating a historic building, with modern *hospitality.*",
    paragraphs: [
      "Historic George Hotel was designed to celebrate the charm of a historic building while offering the comforts of modern hospitality.",
      "Today, it serves as a welcoming destination for travelers who want more than a typical hotel stay.",
      "Guests enjoy spacious suites, modern amenities, and a location that makes exploring Klamath Falls easy — the Amtrak station, restaurants, shops and Klamath Commons Park are all a short walk away.",
    ],
    ctaLabel: "Explore the suites",
  },
  mission: {
    eyebrow: "Our mission",
    heading: "To provide comfortable, stylish accommodations and *exceptional* hospitality for every guest.",
    ctaLabel: "Contact us",
    pillars: [
      { title: "Historic character", body: "Original brick, tall windows and radiators from a building that has watched over downtown for nearly a century." },
      { title: "Modern comfort", body: "Every suite has been renovated with air conditioning, fast WiFi, smart TVs, kitchens and premium bath amenities." },
      { title: "Easy hospitality", body: "24-hour self check-in, professional management and a team that is a message away whenever you need anything." },
    ],
  },
  details: {
    eyebrow: "The details",
    heading: "Every suite, a little *different.*",
    body: "Herringbone floors, mid-century pieces, classic black-and-white tile — each suite has its own character.",
  },
  cta: {
    heading: "Your suite on Main Street is *waiting.*",
  },
};

const CONTACT_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Contact us",
    title: "We're here to *help.*",
    titleWithSuite: "Request your *stay.*",
    intro: "Have questions or need help with your reservation? Our team is happy to assist you.",
  },
  getInTouch: {
    eyebrow: "Get in touch",
    heading: "Talk to a *real* person.",
  },
  quickAnswers: {
    heading: "Quick answers",
    items: [
      { q: "Arrival", a: "24-hour self check-in" },
      { q: "Parking", a: "Street parking nearby" },
      { q: "Laundry", a: "On-site, $2 per load" },
      { q: "Pets", a: "Not allowed" },
      { q: "Smoking", a: "Not allowed inside" },
    ],
  },
  visit: {
    eyebrow: "Visit",
    heading: "Downtown on *Main* *Street.*",
  },
};

const EXPLORE_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Klamath Falls, Oregon",
    title: "Your base for Southern *Oregon.*",
    intro: "Walk to dinner, coffee and the park; catch the train from down the street; spend a day on the rim of Crater Lake.",
  },
  aroundGeorge: {
    eyebrow: "Around The George",
    heading: "Stay central. Walk everywhere. Day-trip to *Crater* *Lake.*",
  },
  scenes: {
    eyebrow: "Just outside",
    heading: "Scenes from *Klamath* *Falls.*",
    body: "Mountain sunsets from the suite windows, murals and historic streets a few steps from the door.",
  },
  localFavourites: {
    eyebrow: "Steps from the door",
    heading: "Local *favourites.*",
    body: "Pizza next door, coffee and pastries for the morning, a martini bar for the evening — and a grocery store a couple of blocks away for anything else.",
  },
  findUs: {
    eyebrow: "Find us",
    heading: "On the *map.*",
  },
  cta: {
    heading: "Explore all day. Come *home* to The George.",
  },
};

const GALLERY_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Gallery",
    title: "Inside *The* *George.*",
    intro: "Boutique suites, a restored 1930s building, and the downtown streets and mountain views just outside.",
  },
  cta: {
    heading: "Seen one you love? Make it *yours.*",
  },
};

const POLICIES_SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Good to know",
    title: "House *policies.*",
    intro: "Everything you need to know before your stay at Historic George Hotel — arrival, house rules and cancellation.",
  },
  arrival: {
    eyebrow: "Arrival & departure",
    title: "Come and go with *ease.*",
  },
  rules: {
    eyebrow: "House rules",
    title: "A few simple *rules.*",
    items: ["No pets", "No smoking inside", "Most suites sleep two; two-bedroom suites sleep four", "On-site laundry, $2 per load"],
  },
  cancellation: {
    eyebrow: "Cancellation",
  },
  building: {
    eyebrow: "The building",
    title: "Life at *The* *George.*",
    items: [
      "A professionally managed building with a mix of long-term residents and short-term guests",
      "Street parking is available nearby",
    ],
  },
  helpCard: {
    eyebrow: "Still have a question?",
    heading: "Our team is happy to *help.*",
    ctaLabel: "Contact us",
  },
};

const PAGES: Record<string, Record<string, Record<string, unknown>>> = {
  about: ABOUT_SECTIONS,
  contact: CONTACT_SECTIONS,
  explore: EXPLORE_SECTIONS,
  gallery: GALLERY_SECTIONS,
  policies: POLICIES_SECTIONS,
};

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found — run create-site-clem.ts first.");

  await db
    .insert(pages)
    .values(PAGE_DEFS.map((p) => ({ siteId: site.id, slug: p.slug, title: p.title, icon: p.icon, order: p.order })))
    .onConflictDoUpdate({
      target: [pages.siteId, pages.slug],
      set: { title: sql`excluded.title`, icon: sql`excluded.icon`, order: sql`excluded."order"` },
    });

  for (const def of PAGE_DEFS) {
    const sections = PAGES[def.slug];
    await db.delete(pageSections).where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, def.slug)));
    const rows = Object.entries(sections).map(([sectionKey, content], order) => ({
      siteId: site.id,
      pageSlug: def.slug,
      sectionKey,
      order,
      content,
    }));
    await db.insert(pageSections).values(rows);
    console.log(`Seeded page '${def.slug}' (${rows.length} sections).`);
  }

  console.log(`Done for ${site.name}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
