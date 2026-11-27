export const BRAND_NAME =
  "SRI SABARI GIRI VASAN AYYAPPAN SEVA SANGAM";

export const BRAND_SHORT = "Sri Sabari Giri Vasan Ayyappan Seva Sangam";

export const BRAND_TAGLINE = "Private contribution & purchase records";

export const BRAND_LOGO = "/brand/logo.jpg";

/** Public site URL when set; otherwise derived from the request origin at export time. */
export const BRAND_WEBSITE =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";

export function resolveBrandWebsite(origin?: string | null): string {
  if (BRAND_WEBSITE) return BRAND_WEBSITE;
  if (origin) return origin.replace(/\/$/, "");
  return BRAND_SHORT;
}
