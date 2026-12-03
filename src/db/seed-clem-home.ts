import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, pageSections } from "./schema";

// Seeds the "home" page sections for the Historic George Hotel site (client:
// Clem) with the exact copy already hardcoded in the frontend's homepage
// components, so the admin panel starts out showing exactly what's live.
// Scoped to only the "home" page slug — never touches any other page.

const SECTIONS: Record<string, Record<string, unknown>> = {
  hero: {
    eyebrow: "Boutique suites · Downtown Klamath Falls",
    heading: "A 1930s landmark, *reimagined* for today.",
  },
  intro: {
    eyebrow: "Welcome to The George",
    heading: "A boutique stay in the *heart* of downtown Klamath Falls.",
    body: "Our property blends historic architecture with modern design. Each suite is thoughtfully curated for comfort, convenience and style — with restaurants, shops and the Amtrak station a short walk away.",
    ctaLabel: "Explore the suites",
  },
  featuredSuites: {
    eyebrow: "The Collection",
    heading: "Sixteen suites, *no* *two* alike.",
    body: "From Art Deco one-bedrooms to the two-bedroom Governor’s Suite — every suite has a kitchen, fast WiFi and self check-in.",
  },
  whyStay: {
    eyebrow: "Why stay at The George",
    heading: "More than a hotel room. A place to *land.*",
    body: "The character of a 1930s landmark with the ease of a modern apartment — and the whole of downtown on your doorstep.",
    items: [
      { title: "Prime downtown location", body: "Steps from restaurants, coffee shops, Klamath Commons Park and the Amtrak station." },
      { title: "Boutique-style suites", body: "Historic architecture meets modern interior design — every suite styled a little differently." },
      { title: "Modern amenities", body: "High-speed WiFi, air conditioning, smart TVs and a kitchen or kitchenette in every suite." },
      { title: "Effortless arrival", body: "24-hour self check-in, on-site laundry and Greystone bath amenities, ready when you are." },
    ],
  },
  bookDirect: {
    eyebrow: "Book direct & save",
    heading: "The best rate is *always* here.",
    body: "The same suites are listed on booking platforms — but reserving with us means no platform fee, our best rate, and a real person on the other end.",
  },
  testimonials: {
    eyebrow: "Guest notes",
    heading: "In our *guests'* own words.",
    body: "Reviews from travellers who have stayed across our suites — from weekend getaways to extended stays.",
  },
  locationTeaser: {
    eyebrow: "The neighbourhood",
    heading: "Downtown on the doorstep. Crater Lake on the *horizon.*",
  },
  cta: {
    eyebrow: "Reserve your stay",
    heading: "Your suite on Main Street is *waiting.*",
    primaryLabel: "Book direct",
    secondaryLabel: "Ask a question",
  },
};

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found — run create-site-clem.ts first.");

  await db.delete(pageSections).where(and(eq(pageSections.siteId, site.id), eq(pageSections.pageSlug, "home")));

  const rows = Object.entries(SECTIONS).map(([sectionKey, content], order) => ({
    siteId: site.id,
    pageSlug: "home",
    sectionKey,
    order,
    content,
  }));
  await db.insert(pageSections).values(rows);
  console.log(`Seeded page 'home' (${rows.length} sections) for ${site.name}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
