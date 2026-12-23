import { makeBundle } from "@/lib/bundle";
import { getIndex } from "@/lib/content";

export const dynamic = "force-static";

/**
 * 静态共享知识库数据包：供提问台、案例剖析、练习自测、根据论透镜四页共用，
 * 避免 4 个页面各自重复内嵌 248 KB JSON，单页 HTML 瘦身 95% 且跨页一次缓存终身复用。
 */
export function GET() {
  const payload = JSON.stringify(makeBundle(getIndex()));
  return new Response(payload, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
