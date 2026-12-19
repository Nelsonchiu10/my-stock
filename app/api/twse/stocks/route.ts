import type { NextRequest } from "next/server";
import { getDailyStocks } from "@/lib/twse";
import type { ApiError, StocksResponse } from "@/lib/types";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 2000;

// GET /api/twse/stocks?q=台積電&limit=50
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().toUpperCase();
  const limit = Number(params.get("limit") ?? DEFAULT_LIMIT);

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return Response.json(
      { error: `limit 必須是 1 到 ${MAX_LIMIT} 的整數` } satisfies ApiError,
      { status: 400 },
    );
  }

  try {
    const all = await getDailyStocks();
    const matched = q
      ? all.filter(
          (s) => s.code.startsWith(q) || s.name.toUpperCase().includes(q),
        )
      : all;

    return Response.json({
      total: matched.length,
      stocks: matched.slice(0, limit),
    } satisfies StocksResponse);
  } catch (error) {
    console.error("[api/twse/stocks]", error);
    return Response.json(
      { error: "無法取得證交所資料，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
