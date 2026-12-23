import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE = (process.env.URL || process.env.DEPLOY_PRIME_URL || "https://jusradix.netlify.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/login/", "/review/", "/account/", "/library/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
