import { connection, type NextRequest } from "next/server";
import { isStockId, MAX_STOCKS } from "@/lib/params";
import { getQuotesWithFallback } from "@/lib/quotes";
import type { ApiError, WatchlistResponse } from "@/lib/types";
import { addToWatchlist, getWatchlist } from "@/lib/watchlist";

const errorResponse = (error: string, status: number) =>
  Response.json({ error } satisfies ApiError, { status });

// GET /api/watchlist
export async function GET() {
  await connection(); // 每次請求都讀資料庫，不要在 build 時預先產生
  try {
    const stocks = await getWatchlist();
    return Response.json({ stocks } satisfies WatchlistResponse);
  } catch (error) {
    console.error("[api/watchlist] GET", error);
    return errorResponse("無法讀取追蹤清單，請確認資料庫連線設定", 503);
  }
}

// POST /api/watchlist  { "code": "2330" }
export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const input =
    body && typeof body === "object" && "code" in body ? body.code : null;
  const code = typeof input === "string" ? input.trim().toUpperCase() : "";
  if (!isStockId(code)) {
    return errorResponse("股票代號格式錯誤，例如 2330", 400);
  }

  let name: string | undefined;
  try {
    name = (await getQuotesWithFallback([code]))[0]?.name;
  } catch (error) {
    console.error("[api/watchlist] lookup", error);
    return errorResponse("無法查詢股票代號，請稍後再試", 502);
  }
  if (!name) return errorResponse(`找不到股票 ${code}`, 404);

  try {
    const stocks = await addToWatchlist({ code, name });
    if (!stocks) {
      const exists = (await getWatchlist()).some((s) => s.code === code);
      return errorResponse(
        exists
          ? `${name}（${code}）已經在追蹤清單中`
          : `追蹤清單最多 ${MAX_STOCKS} 檔，請先移除其他股票`,
        409,
      );
    }
    return Response.json({ stocks } satisfies WatchlistResponse, {
      status: 201,
    });
  } catch (error) {
    console.error("[api/watchlist] POST", error);
    return errorResponse("無法儲存追蹤清單，請確認資料庫連線設定", 503);
  }
}
