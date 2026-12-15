import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://fashion-fire.vercel.app";
  const routes = ["", "/sales", "/stock", "/customers", "/reports", "/category-stock", "/expenses", "/parties", "/insights", "/settings"];
  return routes.map((r) => ({
    url: `${base}${r}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: r === "" ? 1 : 0.8,
  }));
}
