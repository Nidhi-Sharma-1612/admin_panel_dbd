import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { sites, siteSettings } from "./schema";

// Fills in the known, real site-settings fields for Historic George Hotel
// (client: Clem) from the frontend's lib/site.ts, so the admin panel's
// Settings page isn't blank. Only fills fields that are currently empty —
// never overwrites anything already edited in the admin panel. Fields with
// no known real value (WhatsApp, logo URL, social links, response-time
// note) are deliberately left empty rather than fabricated.

const KNOWN: Record<string, string> = {
  siteName: "Historic George Hotel",
  phone: "+1 (925) 548-2779",
  email: "elgazzarc@gmail.com",
  address: "Downtown Klamath Falls, Oregon",
  footerTagline: "Boutique suites in a restored 1930s landmark, in the heart of downtown Klamath Falls.",
  copyrightName: "Historic George Hotel",
};

async function main() {
  const [site] = await db.select().from(sites).where(eq(sites.slug, "clem")).limit(1);
  if (!site) throw new Error("Site 'clem' not found.");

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
