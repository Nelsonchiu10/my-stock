import { getQuotes } from "./mis";
import { getDailyStocks } from "./twse";
import type { Quote } from "./types";

// 最近交易日收盤行情（僅上市股票）
async function getDailyQuotes(stockIds: string[]): Promise<Quote[]> {
  const stocks = await getDailyStocks();
  return stocks
    .filter((stock) => stockIds.includes(stock.code))
    .map(({ close, change, ...stock }) => ({
      code: stock.code,
      name: stock.name,
      date: stock.date,
      time: null,
      price: close,
      source: "daily",
      change,
      changePercent: stock.changePercent,
      previousClose: close !== null && change !== null ? close - change : null,
      open: stock.open,
      high: stock.high,
      low: stock.low,
      volume: stock.volume,
    }));
}

/** 即時報價，即時來源失敗時改用每日收盤行情；查不到的股票不會出現在結果中 */
export async function getQuotesWithFallback(
  stockIds: string[],
): Promise<Quote[]> {
  try {
    return await getQuotes(stockIds);
  } catch (error) {
    console.error("[quotes] MIS failed, using daily data", error);
    return getDailyQuotes(stockIds);
  }
}
