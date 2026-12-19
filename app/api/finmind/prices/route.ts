import type { NextRequest } from "next/server";
import { getDailyPrices } from "@/lib/finmind";
import { parseHistoryParams } from "@/lib/params";
import type { ApiError, PricesResponse } from "@/lib/types";

// GET /api/finmind/prices?stockId=2330&days=30
export async function GET(request: NextRequest) {
  const params = parseHistoryParams(request.nextUrl.searchParams);
  if ("error" in params) {
    return Response.json(params satisfies ApiError, { status: 400 });
  }

  const { stockId, startDate } = params;
  try {
    const prices = await getDailyPrices(stockId, startDate);
    return Response.json({ stockId, prices } satisfies PricesResponse);
  } catch (error) {
    console.error("[api/finmind/prices]", error);
    return Response.json(
      { error: "無法取得 FinMind 資料，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
