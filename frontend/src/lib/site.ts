/**
 * The canonical origin of the app.
 *
 * Metadata, `robots.txt` and the sitemap all need absolute URLs, and all of
 * them should agree on one origin. Set `NEXT_PUBLIC_SITE_URL` in production;
 * localhost is only the honest answer while developing.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
