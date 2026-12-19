import type { NextRequest } from "next/server";
import { isStockId } from "@/lib/params";
import type { ApiError, NewsResponse } from "@/lib/types";
import { getNews } from "@/lib/yahoo-news";

// GET /api/yahoo/news?stockId=2330
export async function GET(request: NextRequest) {
  const stockId = (request.nextUrl.searchParams.get("stockId") ?? "")
    .trim()
    .toUpperCase();
  if (!isStockId(stockId)) {
    return Response.json(
      { error: "stockId 格式錯誤，例如 2330" } satisfies ApiError,
      { status: 400 },
    );
  }

  try {
    const news = await getNews(stockId);
    return Response.json({ stockId, news } satisfies NewsResponse);
  } catch (error) {
    console.error("[api/yahoo/news]", error);
    return Response.json(
      { error: "無法取得新聞，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
