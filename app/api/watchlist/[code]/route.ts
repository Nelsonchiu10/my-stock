import type { NextRequest } from "next/server";
import { isStockId } from "@/lib/params";
import type { ApiError, WatchlistResponse } from "@/lib/types";
import { removeFromWatchlist } from "@/lib/watchlist";

// DELETE /api/watchlist/2330
export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext<"/api/watchlist/[code]">,
) {
  const code = (await params).code.toUpperCase();
  if (!isStockId(code)) {
    return Response.json(
      { error: "股票代號格式錯誤，例如 2330" } satisfies ApiError,
      { status: 400 },
    );
  }

  try {
    const stocks = await removeFromWatchlist(code);
    return Response.json({ stocks } satisfies WatchlistResponse);
  } catch (error) {
    console.error("[api/watchlist] DELETE", error);
    return Response.json(
      { error: "無法移除股票，請確認資料庫連線設定" } satisfies ApiError,
      { status: 503 },
    );
  }
}
