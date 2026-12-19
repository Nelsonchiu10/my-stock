import type { NextRequest } from "next/server";
import { getPer } from "@/lib/finmind";
import { parseHistoryParams } from "@/lib/params";
import type { ApiError, PerResponse } from "@/lib/types";

// GET /api/finmind/per?stockId=2330&days=30
export async function GET(request: NextRequest) {
  const params = parseHistoryParams(request.nextUrl.searchParams);
  if ("error" in params) {
    return Response.json(params satisfies ApiError, { status: 400 });
  }

  const { stockId, startDate } = params;
  try {
    const days = await getPer(stockId, startDate);
    return Response.json({ stockId, days } satisfies PerResponse);
  } catch (error) {
    console.error("[api/finmind/per]", error);
    return Response.json(
      { error: "無法取得本益比資料，請稍後再試" } satisfies ApiError,
      { status: 502 },
    );
  }
}
