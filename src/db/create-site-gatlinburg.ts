import "dotenv/config";
import { randomBytes } from "crypto";
import { appendFileSync, readFileSync } from "fs";
import { join } from "path";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { sites, users, userSites, apiKeys, pages, pageSections, articles } from "./schema";

// Appends the CMS env vars straight into the frontend's .env.local instead of
// printing the key anywhere — same secret-handling approach used for this
// project's other sites.
const FRONTEND_ENV_LOCAL = join(__dirname, "../../../kendra/.env.local");
const ADMIN_PANEL_API_URL = "https://admin.weblaucher.com";

// One-off onboarding script for Gatlinburg Adventure Cabins (client: Kendra's
// second project), following the same pattern as every other site in this
// project. Safe to re-run: every insert is onConflictDoNothing/onConflictDoUpdate.

const SITE_SLUG = "agatlinburgcabin";
const DEFAULT_PAGES = [
  { slug: "home", title: "Home", icon: "home" },
  { slug: "cabins", title: "Cabins", icon: "building" },
  { slug: "the-property", title: "The Property", icon: "map" },
  { slug: "specials", title: "Specials", icon: "gift" },
  { slug: "policies", title: "Policies", icon: "scroll-text" },
  { slug: "contact", title: "Contact", icon: "phone" },
  { slug: "reviews", title: "Reviews", icon: "star" },
  { slug: "smoky-mountain-guide", title: "Smoky Mountain Guide", icon: "book-open" },
  { slug: "arrival", title: "Arrival Guide (private)", icon: "map-pin" },
  { slug: "global", title: "Global (Navbar & Footer)", icon: "globe" },
];

async function main() {
  const [site] = await db
    .insert(sites)
    .values({
      slug: SITE_SLUG,
      name: "Gatlinburg Adventure Cabins",
      domain: "agatlinburgcabin.com",
      frontendUrl: "https://kendra.weblaucher.com",
    })
    .onConflictDoNothing()
    .returning();

  const existingSite = site ?? (await db.select().from(sites).where(eq(sites.slug, SITE_SLUG)).limit(1))[0];
  if (!existingSite) throw new Error("Could not create or find site.");

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@designbydial.com";
  const [user] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (user) {
    await db.insert(userSites).values({ userId: user.id, siteId: existingSite.id }).onConflictDoNothing();
  }

  await db
    .insert(pages)
    .values(DEFAULT_PAGES.map((p, i) => ({ ...p, order: i, siteId: existingSite.id })))
    .onConflictDoNothing();

  // Seed each page's sections with the real, current copy already in the
  // frontend components, so the admin panel isn't empty on first open.
  // Scoped per (pageSlug, sectionKey) — safe to re-run without clobbering.
  const SEED_SECTIONS: { pageSlug: string; sectionKey: string; content: Record<string, unknown> }[] = [
    {
      pageSlug: "home",
      sectionKey: "hero",
      content: {
        heading1: "A Little Wild.",
        heading2: "Wonderfully Secluded.",
        tagline: "Twelve rustic cabins on a thirty-acre river preserve in the Smokies, designed and built for nature and romance.",
        // Exactly 4 — the crossfade CSS animation is built for a fixed 24s/4-slide cycle.
        slides: [
          { image: "https://kendra.weblaucher.com/images/property/01.jpg", alt: "Aerial view of a cabin among red and gold fall trees" },
          { image: "https://kendra.weblaucher.com/images/mountain-laurel/01.jpg", alt: "Mountain Laurel log cabin in fall color" },
          { image: "https://kendra.weblaucher.com/images/property/03.jpg", alt: "The river in fall, gold trees reflected in still water" },
          { image: "https://kendra.weblaucher.com/images/mountain-mint/02.jpg", alt: "Rocking chairs before a stone fireplace" },
        ],
      },
    },
    {
      pageSlug: "home",
      sectionKey: "insideEveryCabin",
      content: {
        title: "Three small luxuries,",
        accent: "waiting for you.",
        intro: "Whichever wildflower you choose, the evening ritual is the same: a soak under the trees, a fire in the hearth, and a jacuzzi built for two.",
        features: [
          { title: "A private hot tub", body: "On your own deck, with nothing but forest beyond the rail.", image: "https://kendra.weblaucher.com/images/golden-glow/03.jpg" },
          { title: "A heart-shaped jacuzzi", body: "For two, a few steps from the bed.", image: "https://kendra.weblaucher.com/images/pine-needle/04.jpg" },
          { title: "A wood-burning fireplace", body: "Stone hearths with rockers pulled up close.", image: "https://kendra.weblaucher.com/images/foxglove/02.jpg" },
        ],
      },
    },
    {
      pageSlug: "home",
      sectionKey: "factTile",
      content: { title: "Twelve cabins,", accent: "one quiet mountain.", image: "https://kendra.weblaucher.com/images/property/04.jpg" },
    },
    {
      pageSlug: "home",
      sectionKey: "cabinsShowcase",
      content: {
        title: "Rustic and romantic,",
        accent: "tucked into the trees.",
        intro: "Twelve rustic mountain hideaways, each with its own name inspired by the flowers, forests, and natural beauty of the Smokies.",
      },
    },
    {
      pageSlug: "home",
      sectionKey: "madeForTwo",
      content: {
        image: "https://kendra.weblaucher.com/images/pine-needle/02.jpg",
        caption: "Pine Needle · bed, fire & jacuzzi for two",
        title: "Honeymoons, anniversaries,",
        accent: "and no particular reason.",
        intro: "Whatever you're celebrating, there's a cabin in the woods with room for just the two of you.",
        occasions: [
          { title: "Honeymoons", body: "Start married life by your own fire." },
          { title: "Anniversaries", body: "A quiet night to celebrate the years." },
          { title: "Elopements", body: "Stay five nights and add a private ceremony." },
          { title: "Just because", body: "No reason needed. Just the two of you." },
        ],
        noteLabel: "Elope in the Smokies:",
        note: "stay five nights or more and add a private ceremony in the log chapel at Creekwalk Inn at Whisperwood Farm ($599).",
        ctaLabel: "See our specials",
      },
    },
    {
      pageSlug: "home",
      sectionKey: "riverPath",
      content: {
        title: "A trail through the woods,",
        accent: "down to the water.",
        intro: "A private trail winds from the cabins to a bend in the river: 700 ft of riverbank, a swimming hole, and nobody else.",
        steps: [
          { title: "Leave from your cabin", body: "Hand-carved signs mark the way.", image: "https://kendra.weblaucher.com/images/mountain-laurel/12.jpg" },
          { title: "Through 30 acres of hardwoods", body: "Gold and copper every October.", image: "https://kendra.weblaucher.com/images/property/08.jpg" },
          { title: "Swim at the river bend", body: "A deep, quiet pool all to yourselves.", image: "https://kendra.weblaucher.com/images/property/06.jpg" },
        ],
      },
    },
    {
      pageSlug: "home",
      sectionKey: "guestReviews",
      content: { title: "In our guests'", accent: "own words." },
    },
    {
      pageSlug: "global",
      sectionKey: "bookDirect",
      content: {
        image: "https://kendra.weblaucher.com/images/golden-glow/02.jpg",
        title: "Your cabin is waiting",
        accent: "on the mountain.",
      },
    },
    {
      pageSlug: "cabins",
      sectionKey: "hero",
      content: {
        title: "Find your",
        accent: "hideaway.",
        intro: `Eleven studios for two and one family cabin, spread across 30 wooded acres. Pick your dates to see live prices.`,
        image: "https://kendra.weblaucher.com/images/property/14.jpg",
      },
    },
    {
      pageSlug: "cabins",
      sectionKey: "helpCard",
      content: {
        heading: "Can't decide?",
        accent: "We'll help you choose.",
        body: "The studios share the same cozy layout, so it comes down to the setting. Tell us what you're after and we'll suggest a cabin.",
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "hero",
      content: {
        title: "Everything you need,",
        accent: "before you arrive.",
        intro: "A few simple things that help every stay go smoothly. Anything else, just ask.",
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "stay",
      content: {
        eyebrow: "Your stay",
        title: "Arriving & staying",
        rows: [
          { title: "Electronic check-in", body: "There's no office to visit. Your arrival details and door access are sent before your stay." },
          {
            title: "Age & families",
            body: "The primary renter on every booking must be 18 or older; it doesn't mean children aren't allowed. Our studio cabins have a strict 2-guest maximum regardless of age, so they can't take a couple with a child. Families are welcome in Mountain Laurel, our two-bedroom cabin.",
          },
          { title: "No smoking", body: "All cabins are non-smoking, inside and on the decks." },
          { title: "Firewood", body: "Every cabin has a wood-burning fireplace. Please bring your own firewood." },
        ],
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "pets",
      content: {
        eyebrow: "Pets",
        title: "Bringing your dog",
        rows: [
          { title: "Dog-friendly cabins", body: "Pine Needle, Teaberry, Mountain Camellia and Sweetbriar welcome dogs. All other cabins are pet-free." },
          { title: "Pet fee", body: "$50 per dog, with a maximum of 2 dogs." },
          { title: "Exceptions", body: "Need something different? Just ask us before you book and we'll do our best." },
        ],
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "mountain",
      content: {
        eyebrow: "On the mountain",
        title: "Getting here",
        rows: [
          {
            title: "Mountain roads",
            body: "Our cabins are reached by mountain roads that are steep, winding and gravel-covered in some areas. A two-wheel-drive vehicle is fine for most of the year, but in rain or mud, or in ice and snow, four-wheel drive and/or tire chains may be needed. Guests are responsible for having a vehicle, and any equipment, suited to the road and weather conditions during their stay.",
          },
          { title: "Stairs", body: "Most cabins are reached by wooden stairs up to the deck." },
        ],
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "booking",
      content: {
        eyebrow: "Booking",
        title: "Booking & cancellation",
        rows: [
          { title: "Cancellation", body: "Cancellation terms depend on your dates and are shown when you book." },
          { title: "Changes", body: "To change your dates, call or text 865-686-8200 or email stay@agatlinburgcabin.com." },
        ],
      },
    },
    {
      pageSlug: "policies",
      sectionKey: "helpCard",
      content: {
        heading: "Still wondering about something?",
        accent: "We're happy to help.",
      },
    },
    {
      pageSlug: "contact",
      sectionKey: "hero",
      content: {
        title: "We'd love to",
        accent: "hear from you.",
        intro: "Questions about a cabin, a celebration or your reservation? Call, text or email, and a real person will help.",
      },
    },
    {
      pageSlug: "contact",
      sectionKey: "panel",
      content: {
        image: "https://kendra.weblaucher.com/images/property/01.jpg",
        note: "The address marks the start of the private drive. Arrival directions are sent after you book, so please don't rely on GPS past that point.",
      },
    },
    {
      pageSlug: "contact",
      sectionKey: "helpCard",
      content: {
        heading: "Most answers are in",
        accent: "Good to know.",
        body: "Check-in times, children, pets, mountain roads and booking terms.",
      },
    },
    {
      pageSlug: "the-property",
      sectionKey: "hero",
      content: {
        image: "https://kendra.weblaucher.com/images/property/04.jpg",
        title: "Thirty acres of woods,",
        accent: "and a river of your own.",
        intro: "A private mountainside in the Smokies, kept wild for our guests. Twelve cabins, one trail, and a quiet bend in the river.",
      },
    },
    {
      pageSlug: "the-property",
      sectionKey: "land",
      content: {
        title: "Twelve cabins,",
        accent: "scattered through the trees.",
        intro: "The cabins sit apart along gravel lanes on the mountainside. Between them is nothing but forest and, in season, the wildflowers they're named for.",
        features: [
          { title: "Hardwood forest", body: "Tall hardwoods and pines that turn gold, red and copper every October." },
          { title: "Hand-carved signs", body: "Each cabin sits on its own lane, marked with a sign carved with its wildflower." },
          { title: "Room to wander", body: "No neighbors on your deck. Just birdsong, the river and the trees." },
        ],
        photo1: "https://kendra.weblaucher.com/images/property/01.jpg",
        photo2: "https://kendra.weblaucher.com/images/property/08.jpg",
        photo3: "https://kendra.weblaucher.com/images/property/13.jpg",
      },
    },
    {
      pageSlug: "the-property",
      sectionKey: "riverPath",
      content: {
        title: "From your deck",
        accent: "down to the water.",
        intro: "Pack a picnic and follow the trail through the woods. At the bottom, the river bends around a deep, quiet pool: perfect for a summer swim, a fishing line, or sitting on the rocks.",
        items: [
          { image: "https://kendra.weblaucher.com/images/property/15.jpg", caption: "The river bend" },
          { image: "https://kendra.weblaucher.com/images/property/02.jpg", caption: "The swimming hole" },
          { image: "https://kendra.weblaucher.com/images/property/12.jpg", caption: "The trail down" },
          { image: "https://kendra.weblaucher.com/images/property/06.jpg", caption: "Riverbank in October" },
          { image: "https://kendra.weblaucher.com/images/property/03.jpg", caption: "Rocks for sitting" },
        ],
      },
    },
    {
      pageSlug: "the-property",
      sectionKey: "fieldGuide",
      content: {
        title: "The stories",
        accent: "behind the names.",
        intro: "Each name is inspired by the flowers, forests and natural beauty of the Smokies: silverbells in April, laurel in May, white pines all year.",
      },
    },
    {
      pageSlug: "reviews",
      sectionKey: "hero",
      content: {
        title: "In our guests'",
        accent: "own words.",
      },
    },
    {
      pageSlug: "reviews",
      sectionKey: "emptyState",
      content: {
        heading: "Guest reviews are on their way",
        body: "Stayed with us? We'd love to hear how it went.",
      },
    },
    {
      pageSlug: "specials",
      sectionKey: "hero",
      content: {
        image: "https://kendra.weblaucher.com/images/passion-flower/02.jpg",
        title: "Stay a little longer,",
        accent: "slow down a little more.",
        intro: "A private elopement in the Smokies, a quiet midweek escape, or a full week in the woods.",
      },
    },
    {
      pageSlug: "specials",
      sectionKey: "helpCard",
      content: {
        heading: "Questions about a special?",
        accent: "Just ask.",
      },
    },
    {
      pageSlug: "smoky-mountain-guide",
      sectionKey: "hero",
      content: {
        title: "Notes from",
        accent: "the mountain.",
        intro: "Seasons, trails and slow days out. Local ideas for making the most of your time in the Smokies, from your hosts on the mountain.",
      },
    },
    // Arrival guide: still mostly [PLACEHOLDER] pending Kendra's booklet
    // (see kendra/data/arrival.ts and kendra/TODO.md). Seeded here with the
    // exact same placeholder text, so she can fill it in herself in the
    // admin panel — including uploading a photo per step — instead of a
    // developer editing the file.
    {
      pageSlug: "arrival",
      sectionKey: "gps",
      content: { landmark: "[PLACEHOLDER: the last turn or landmark]" },
    },
    {
      pageSlug: "arrival",
      sectionKey: "steps",
      content: {
        items: [
          { title: "Head for the start of the private drive", body: "Set your maps app to the address below. It takes you to the start of the Wildflower Wilderness private drive. From there, stop using GPS and follow these steps.", look: "1717 Locust Ridge Rd, Sevierville", photo: "" },
          { title: "[PLACEHOLDER] First turn", body: "[PLACEHOLDER: describe the turn, e.g. which direction, the road name and what guests will see just before it.]", look: "[PLACEHOLDER: landmark or distance]", photo: "" },
          { title: "[PLACEHOLDER] Where GPS goes wrong", body: "[PLACEHOLDER: explain the route GPS suggests, why it's impassable, and which way to go instead.]", look: "[PLACEHOLDER: what to look for]", photo: "" },
          { title: "[PLACEHOLDER] Up the gravel road", body: "[PLACEHOLDER: describe the climb, any forks and which way to keep. Mention driving slowly and staying to the right on blind curves.]", look: "[PLACEHOLDER: distance]", photo: "" },
          { title: "[PLACEHOLDER] Find your cabin's sign", body: "[PLACEHOLDER: describe the hand-carved signs and where each cabin's lane turns off. Your cabin's name is on your confirmation.]", look: "Hand-carved sign with your cabin's name", photo: "" },
          { title: "[PLACEHOLDER] Park and head up", body: "[PLACEHOLDER: where to park, and the stairs up to the deck and front door.]", look: "", photo: "" },
        ],
      },
    },
    {
      pageSlug: "arrival",
      sectionKey: "checkIn",
      content: {
        items: [
          { title: "Your door code", body: "[PLACEHOLDER: how and when the door code is sent, e.g. by text on the morning of arrival.]" },
          { title: "Wi-Fi", body: "[PLACEHOLDER: network name and password, or where they're posted in the cabin.]" },
          { title: "Cell signal", body: "[PLACEHOLDER: what signal is like on the mountain, and which carriers work best.]" },
        ],
      },
    },
    {
      pageSlug: "arrival",
      sectionKey: "houseNotes",
      content: {
        items: [
          { title: "Hot tub", body: "[PLACEHOLDER: cover, temperature and any rules.]" },
          { title: "Fireplace", body: "[PLACEHOLDER: firewood, how to light it safely and the damper.]" },
          { title: "Trash & wildlife", body: "[PLACEHOLDER: where trash goes. Bears live here, so never leave food or trash outside.]" },
          { title: "Checkout", body: "[PLACEHOLDER: checkout checklist, e.g. dishes, towels, hot tub cover, lock up.]" },
        ],
      },
    },
    {
      pageSlug: "global",
      sectionKey: "navbar",
      content: { bookLabel: "Find your cabin" },
    },
    {
      pageSlug: "global",
      sectionKey: "footer",
      content: { tagline: "Twelve rustic cabins on a 30-acre river preserve in the Smokies, designed and built for nature and romance." },
    },
  ];
  for (const { pageSlug, sectionKey, content } of SEED_SECTIONS) {
    const [existing] = await db
      .select()
      .from(pageSections)
      .where(and(eq(pageSections.siteId, existingSite.id), eq(pageSections.pageSlug, pageSlug), eq(pageSections.sectionKey, sectionKey)))
      .limit(1);
    if (!existing) {
      await db.insert(pageSections).values({ siteId: existingSite.id, pageSlug, sectionKey, order: 0, content });
    }
  }

  // Seed the four starter Smoky Mountain Guide posts (currently hardcoded in
  // data/guide.ts) into the admin's Blog, so Kendra can write and edit them
  // herself. onConflictDoNothing on (siteId, slug): safe to re-run, and
  // won't overwrite a post she's already edited in the admin.
  const ARTICLES: {
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    publishedAt: string;
    coverImage: string;
    cabins: string[];
    body: string;
  }[] = [
    {
      slug: "fall-color-in-the-smokies",
      title: "Fall color in the Smokies: when to come and where to look",
      excerpt: "The leaves change from the top of the mountains down. Here's how to time your trip, and the drives and walks that show it off best.",
      category: "Seasons",
      publishedAt: "2026-11-20",
      coverImage: "https://kendra.weblaucher.com/images/property/05.jpg",
      cabins: ["mountain-laurel", "forget-me-not"],
      body: `Fall is the busiest and most beautiful time of year in the Great Smoky Mountains. The park holds more than a hundred kinds of native trees, so instead of one color, whole ridges turn gold, copper, scarlet and plum at once.

## When the color peaks

Color starts at the highest elevations and works its way down the mountains over several weeks.

- **Late September to early October:** the high peaks and ridgelines turn first.
- **Mid-October to early November:** the peak for the middle and lower elevations, including the valleys around Gatlinburg, Pigeon Forge and Sevierville.

Every year is a little different. A dry summer or an early cold snap can shift things by a week or two, so it's worth checking a fall color report the week before you come.

## Drives worth taking

You can see a lot of color without leaving the car:

- **Newfound Gap Road** climbs from Gatlinburg over the crest of the mountains, through every elevation band in one drive.
- **Roaring Fork Motor Nature Trail** is a narrow, one-way loop just outside Gatlinburg, with old cabins, mossy streams and trailheads along the way. It closes for the winter, so go in fall.
- **Foothills Parkway** has wide, open overlooks with long views across the ridges.

Go early in the morning, especially on October weekends. The light is softer and the roads are quieter.

## Or stay right here

Some of the best color is on the mountain itself. Our 30 acres of hardwoods turn gold and red in October, and the River Path takes you down through them to the water. A slow morning on the deck, with coffee and the trees changing around you, is hard to beat.

## Good to know

- **Book early.** October is the busiest month of the year in the Smokies.
- **Bring layers.** Mornings can be cold and afternoons warm, and it's cooler at higher elevations.
- **Parking in the national park** needs a parking tag if you stop for more than 15 minutes. You can buy one online or at visitor centers.`,
    },
    {
      slug: "romantic-weekend-near-gatlinburg",
      title: "A romantic weekend near Gatlinburg: a two-day plan",
      excerpt: "Hot tubs, waterfalls, slow dinners and one very good view. A relaxed two-day plan for couples, built around your cabin.",
      category: "For two",
      publishedAt: "2026-11-12",
      coverImage: "https://kendra.weblaucher.com/images/pine-needle/02.jpg",
      cabins: ["pine-needle", "golden-glow"],
      body: `The best romantic weekends in the Smokies aren't packed with plans. This one leaves plenty of room for the fire, the hot tub and doing nothing at all.

## Day one: arrive and settle in

Check-in is from 4:00 PM, so pick up groceries and a bottle of something nice on the way. Follow the arrival directions we send, not your GPS, for the last stretch up the mountain.

Once you're in, light the fire and run the jacuzzi. Dinner at the cabin keeps the first night simple. End the night in the hot tub on the deck, listening to the woods.

## Day two: the mountains

Have a slow breakfast, then head into the national park.

- **Morning:** drive the Roaring Fork Motor Nature Trail (open spring to fall) and walk to **Grotto Falls**, an easy-to-moderate hike of about 2.6 miles round trip. The trail passes behind the waterfall.
- **Afternoon:** wander downtown Gatlinburg for a late lunch, coffee and a browse through the shops and galleries.
- **Evening:** come back up the mountain before dark for a sunset on the deck.

## Make it a little more special

Planning to marry? Stay five nights or more and you can add a private elopement ceremony in the log chapel at Creekwalk Inn at Whisperwood Farm. See our [specials](/specials) for details.

## Our tips for two

- **Pick a cabin with the view you want.** Every studio has a jacuzzi, a hot tub and a wood-burning fireplace. [Browse the cabins](/cabins) to choose.
- **Plan one big thing a day,** not three. The best part is the time in between.
- **Walk the River Path.** It's a private trail from the cabins down to a quiet bend in the river.`,
    },
    {
      slug: "waterfall-hikes-near-gatlinburg",
      title: "Waterfall hikes near Gatlinburg, from easy to all-day",
      excerpt: "Four waterfall walks within reach of the cabins, with distances, difficulty and the best time to go.",
      category: "Hiking",
      publishedAt: "2026-11-02",
      coverImage: "https://kendra.weblaucher.com/images/property/02.jpg",
      cabins: [],
      body: `The Smokies get a lot of rain, and that means waterfalls everywhere. Here are four favorites near the cabins, from an easy morning stroll to a full-day climb.

## Grotto Falls (easy to moderate)

About **2.6 miles round trip** on the Trillium Gap Trail, off the Roaring Fork Motor Nature Trail. A gentle climb through old hemlock forest ends at a 25-foot waterfall you can walk behind. Best on a weekday morning. Roaring Fork closes for the winter, so this is a spring-to-fall hike.

## Hen Wallow Falls (moderate)

About **4.4 miles round trip** from the Cosby area, on the quieter northeast side of the park. The falls fan out over a wide rock face, about 90 feet tall. It's a good choice when the Gatlinburg trails are busy.

## Abrams Falls (moderate)

About **5 miles round trip** from Cades Cove. The trail follows Abrams Creek through the woods to a short, powerful waterfall that drops into a wide pool. Make a day of it with a drive around the Cades Cove loop and an eye out for deer and wild turkeys.

## Rainbow Falls (strenuous)

About **5.4 miles round trip** with a steady climb of around 1,500 feet. Rainbow Falls drops about 80 feet, and on a sunny afternoon the spray makes a rainbow. Allow most of a day and bring plenty of water.

## Before you go

- **Parking tags** are required to park in the national park for more than 15 minutes. Buy one online or at a visitor center.
- **Stay off the rocks at the top of waterfalls.** They're slippery and dangerous.
- **Check trail status** on the National Park Service website before you set out, since trails and roads close for repairs and weather.
- **Start early.** Trailhead parking fills fast in summer and fall.

After a long hike, nothing beats getting back to the cabin and into the hot tub.`,
    },
    {
      slug: "winter-in-the-smokies",
      title: "Winter in the Smokies: quiet trails, warm fires and holiday lights",
      excerpt: "Fewer crowds, clear views through bare trees and the best excuse for a fire. Why winter might be our favorite season, and how to plan for it.",
      category: "Seasons",
      publishedAt: "2026-10-24",
      coverImage: "https://kendra.weblaucher.com/images/silver-bell/05.jpg",
      cabins: ["silver-bell", "passion-flower"],
      body: `Winter is the quiet season in the Smokies. The crowds thin out, the views open up through the bare trees, and a cabin with a fireplace and a hot tub feels exactly right.

## Why come in winter

- **Peace and quiet.** Trails, overlooks and restaurants are far less busy than in summer or fall.
- **Long views.** Without the leaves, you can see the shape of the mountains from the deck and the trails.
- **The occasional snow.** The high peaks often get a dusting. Watching it fall from a hot tub is something else.

## Holiday lights

From November into the new year, the towns light up. **Gatlinburg** and **Pigeon Forge** both put on their Winterfest light displays, and Dollywood's Christmas season is a favorite for many visitors. All are an easy drive from the cabins.

## Winter road tips

- **Some park roads close for the season.** The road to Kuwohi (formerly Clingmans Dome) and the Roaring Fork Motor Nature Trail close for the winter, and Newfound Gap Road can close temporarily in snow and ice.
- **Our roads are mountain roads.** They're steep, winding and gravel-covered in places. In ice and snow, four-wheel drive and/or tire chains may be needed, so come prepared.
- **Use our directions, not your GPS,** for the last stretch to the cabin.

## Cabin days

On the coldest days, don't go anywhere. Bring a stack of books and something to cook slowly, keep the fire going, and alternate between the jacuzzi inside and the hot tub outside. That's what winter on the mountain is for.`,
    },
  ];
  for (const a of ARTICLES) {
    await db
      .insert(articles)
      .values({
        siteId: existingSite.id,
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        coverImage: a.coverImage,
        category: a.category,
        cabins: a.cabins,
        status: "published",
        publishedAt: new Date(a.publishedAt),
      })
      .onConflictDoNothing();
  }

  const [existingKey] = await db.select().from(apiKeys).where(eq(apiKeys.siteId, existingSite.id)).limit(1);
  if (!existingKey) {
    const key = randomBytes(24).toString("base64url");
    await db.insert(apiKeys).values({ siteId: existingSite.id, key, label: "frontend" });

    const existingEnv = (() => {
      try {
        return readFileSync(FRONTEND_ENV_LOCAL, "utf-8");
      } catch {
        return "";
      }
    })();
    if (!existingEnv.includes("ADMIN_PANEL_API_URL")) {
      appendFileSync(
        FRONTEND_ENV_LOCAL,
        `\n# Design by Dial admin panel (CMS for editable site content). Site slug: ${existingSite.slug}.\nADMIN_PANEL_API_URL=${ADMIN_PANEL_API_URL}\nADMIN_PANEL_API_KEY=${key}\n`,
      );
      console.log(`Created site '${existingSite.slug}' (${existingSite.name}) with a new API key, written to kendra/.env.local.`);
    } else {
      console.log(`Created site '${existingSite.slug}' (${existingSite.name}) with a new API key, but kendra/.env.local already has ADMIN_PANEL_API_URL — not overwriting. Set ADMIN_PANEL_API_KEY there manually.`);
    }
  } else {
    console.log(`Site '${existingSite.slug}' already has an API key (label: ${existingKey.label ?? "none"}) — not creating another.`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
