// Scoped per-site feature toggles for the admin panel nav. Only sites listed
// here are affected — every other site keeps every feature enabled, same as
// before this file existed.
const DISABLED_FEATURES: Record<string, ("faqs" | "blog")[]> = {
  // Historic George Hotel doesn't use FAQs or the blog.
  clem: ["faqs", "blog"],
  // Gatlinburg Adventure Cabins doesn't use FAQs (it does use the Blog, for the Smoky Mountain Guide).
  agatlinburgcabin: ["faqs"],
};

export function isFeatureEnabled(siteSlug: string | undefined | null, feature: "faqs" | "blog"): boolean {
  if (!siteSlug) return true;
  return !DISABLED_FEATURES[siteSlug]?.includes(feature);
}
