import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://cds-transport.edu.sa"
).replace(/\/+$/, "");

/**
 * Generates robots.txt rules allowing public discovery routes
 * while blocking private management portals from search engine indexing.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/packages", "/subscribe", "/faq"],
        disallow: ["/admin", "/parent", "/driver"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
