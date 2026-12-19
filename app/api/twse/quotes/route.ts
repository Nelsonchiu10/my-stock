import type { NextRequest } from "next/server";
import { isStockId, MAX_STOCKS, taipeiTime } from "@/lib/params";
import { getQuotesWithFallback } from "@/lib/quotes";
import type { ApiError, QuotesResponse } from "@/lib/types";

// GET /api/twse/quotes?stockIds=2330,2317
// 查不到的股票不會出現在 quotes 中
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get("stockIds") ?? "";
  const stockIds = [...new Set(text.toUpperCase().split(","))].sort();
  if (!stockIds.every(isStockId) || stockIds.length > MAX_STOCKS) {
    return Response.json(
      {
        error: `stockIds 格式錯誤，例如 2330,2317，最多 ${MAX_STOCKS} 檔`,
      } satisfies ApiError,
      { status: 400 },
    );
  }

  try {
    const quotes = await getQuotesWithFallback(stockIds);

    // 報價日期是今天才算開盤，這樣國定假日也會正確判斷
    const now = taipeiTime();
    const marketOpen =
      quotes.some((quote) => quote.date === now.date) &&
      now.time >= "09:00:00" &&
      now.time < "13:31:00";
    return Response.json({ marketOpen, quotes } satisfies QuotesResponse);
  } catch (error) {
    console.error("[api/twse/quotes]", error);
    return Response.json(
      { error: "無法取得股價，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
