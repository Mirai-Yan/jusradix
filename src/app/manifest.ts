import type { MetadataRoute } from "next";
import { ONLINE_DEMO } from "@/lib/deploy";

/** PWA 应用清单 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "法脉 刑法学",
    short_name: "法脉",
    description: "顺着具体争议，一路追到各家学说的根本分歧。",
    lang: "zh-CN",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#faf9f6",
    categories: ["education", "books"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "提问", url: "/ask/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "案例分析", url: "/case/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      ONLINE_DEMO
        ? { name: "罪名卡片", url: "/crimes/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }
        : { name: "我的资料库", url: "/library/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "繁星图", url: "/graph/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
