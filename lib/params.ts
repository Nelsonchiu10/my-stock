/** 追蹤清單與單次報價查詢的股票數上限 */
export const MAX_STOCKS = 20;

const MAX_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 台灣時間的 YYYY-MM-DD 與 HH:mm:ss */
export function taipeiTime(timestamp = Date.now()) {
  const iso = new Date(timestamp + 8 * 60 * 60 * 1000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 19) };
}

/** 台灣時間 N 天前的日期，YYYY-MM-DD */
export const daysAgo = (days: number) =>
  taipeiTime(Date.now() - days * DAY_MS).date;

export const isStockId = (text: string) => /^\d{4,5}[0-9A-Z]?$/.test(text);

/** 歷史資料 API 共用的參數：stockId 與 days（預設 30） */
export function parseHistoryParams(
  params: URLSearchParams,
): { stockId: string; startDate: string } | { error: string } {
  const stockId = (params.get("stockId") ?? "").trim().toUpperCase();
  if (!isStockId(stockId)) return { error: "stockId 格式錯誤，例如 2330" };

  const days = Number(params.get("days") ?? 30);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    return { error: `days 必須是 1 到 ${MAX_DAYS} 的整數` };
  }
  return { stockId, startDate: daysAgo(days) };
}
