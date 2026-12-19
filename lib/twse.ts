import { cacheLife } from "next/cache";
import type { Stock } from "./types";

const URL = "https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL";

type TwseRow = {
  Date: string;
  Code: string;
  Name: string;
  TradeVolume: string;
  TradeValue: string;
  OpeningPrice: string;
  HighestPrice: string;
  LowestPrice: string;
  ClosingPrice: string;
  Change: string;
};

// 無成交的欄位是空字串，不能直接 Number()，否則會變成 0
function toNumber(text: string): number | null {
  if (text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

// 民國年 "1151218" -> "2026-12-18"
function rocToIso(date: string): string {
  const year = Number(date.slice(0, -4)) + 1911;
  return `${year}-${date.slice(-4, -2)}-${date.slice(-2)}`;
}

function toStock(row: TwseRow): Stock {
  const close = toNumber(row.ClosingPrice);
  const change = close === null ? null : toNumber(row.Change);
  const previous = close !== null && change !== null ? close - change : 0;

  return {
    code: row.Code,
    name: row.Name,
    date: rocToIso(row.Date),
    open: toNumber(row.OpeningPrice),
    high: toNumber(row.HighestPrice),
    low: toNumber(row.LowestPrice),
    close,
    change,
    changePercent:
      change !== null && previous > 0 ? (change / previous) * 100 : null,
    volume: toNumber(row.TradeVolume) ?? 0,
    value: toNumber(row.TradeValue) ?? 0,
  };
}

/** 全部上市股票最近交易日行情，依成交金額由大到小排序 */
export async function getDailyStocks(): Promise<Stock[]> {
  "use cache";
  cacheLife("hours");

  const res = await fetch(URL, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`TWSE responded with ${res.status}`);

  const rows: TwseRow[] = await res.json();
  return rows.map(toStock).sort((a, b) => b.value - a.value);
}
