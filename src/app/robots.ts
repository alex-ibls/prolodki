import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account",
        "/admin",
        "/api",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/cart",
        "/checkout",
        "/orders",
        "/favorites",
        "/history",
        "/compare",
        "/verify-email",
        "/captcha",
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.domain,
  };
}
