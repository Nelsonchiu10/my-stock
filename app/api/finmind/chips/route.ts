import type { NextRequest } from "next/server";
import {
  getDailyPrices,
  getForeignHolding,
  getInstitutional,
  getMargin,
} from "@/lib/finmind";
import { parseHistoryParams } from "@/lib/params";
import type { ApiError, ChipsResponse } from "@/lib/types";

// GET /api/finmind/chips?stockId=2330&days=30
export async function GET(request: NextRequest) {
  const params = parseHistoryParams(request.nextUrl.searchParams);
  if ("error" in params) {
    return Response.json(params satisfies ApiError, { status: 400 });
  }

  const { stockId, startDate } = params;
  try {
    const [institutional, margin, foreignHolding, prices] = await Promise.all([
      getInstitutional(stockId, startDate),
      getMargin(stockId, startDate),
      getForeignHolding(stockId, startDate),
      getDailyPrices(stockId, startDate),
    ]);
    const averagePrices = new Map(
      prices
        .filter((p) => p.volume > 0)
        .map((p) => [p.date, p.value / p.volume]),
    );
    return Response.json({
      stockId,
      institutional: institutional.map((day) => ({
        ...day,
        averagePrice: averagePrices.get(day.date) ?? null,
      })),
      margin,
      foreignHolding,
    } satisfies ChipsResponse);
  } catch (error) {
    console.error("[api/finmind/chips]", error);
    return Response.json(
      { error: "無法取得籌碼資料，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
