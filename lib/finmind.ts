import { cacheLife } from "next/cache";
import type {
  DailyPrice,
  ForeignHoldingDay,
  InstitutionalDay,
  MarginDay,
  PerDay,
} from "./types";

const URL = "https://api.finmindtrade.com/api/v4/data";

/** 抓取單一股票自 startDate (YYYY-MM-DD) 起的 FinMind 資料集，由舊到新 */
async function fetchDataset<Row>(
  dataset: string,
  stockId: string,
  startDate: string,
): Promise<Row[]> {
  const params = new URLSearchParams({
    dataset,
    data_id: stockId,
    start_date: startDate,
  });
  // 選填：有 token 時流量上限較高。只在後端使用，不要加 NEXT_PUBLIC_ 前綴
  const token = process.env.FINMIND_TOKEN;
  const res = await fetch(`${URL}?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`FinMind ${dataset} responded ${res.status}`);

  const body: { status: number; msg: string; data: Row[] } = await res.json();
  if (body.status !== 200) throw new Error(`FinMind ${dataset}: ${body.msg}`);
  return body.data;
}

/** 每日股價 */
export async function getDailyPrices(
  stockId: string,
  startDate: string,
): Promise<DailyPrice[]> {
  "use cache";
  cacheLife("hours");

  const rows = await fetchDataset<{
    date: string;
    open: number;
    max: number;
    min: number;
    close: number;
    spread: number;
    Trading_Volume: number;
    Trading_money: number;
  }>("TaiwanStockPrice", stockId, startDate);

  return rows
    .filter((row) => row.close > 0) // 無成交日的價格為 0
    .map((row) => ({
      date: row.date,
      open: row.open,
      high: row.max,
      low: row.min,
      close: row.close,
      change: row.spread,
      volume: row.Trading_Volume,
      value: row.Trading_money,
    }));
}

const INVESTOR_GROUP: Record<string, "foreign" | "trust" | "dealer"> = {
  Foreign_Investor: "foreign",
  Foreign_Dealer_Self: "foreign",
  Investment_Trust: "trust",
  Dealer_self: "dealer",
  Dealer_Hedging: "dealer",
};

/** 三大法人每日買進、賣出與買賣超 */
export async function getInstitutional(
  stockId: string,
  startDate: string,
): Promise<InstitutionalDay[]> {
  "use cache";
  cacheLife("hours");

  const rows = await fetchDataset<{
    date: string;
    name: string;
    buy: number;
    sell: number;
  }>("TaiwanStockInstitutionalInvestorsBuySell", stockId, startDate);

  // 來源每天有多列（每種法人一列），合併成一天一筆
  const days = new Map<string, InstitutionalDay>();
  for (const { date, name, buy, sell } of rows) {
    const group = INVESTOR_GROUP[name];
    if (!group) continue;
    const day = days.get(date) ?? {
      date,
      foreign: { buy: 0, sell: 0, net: 0 },
      trust: { buy: 0, sell: 0, net: 0 },
      dealer: { buy: 0, sell: 0, net: 0 },
      total: { buy: 0, sell: 0, net: 0 },
    };
    for (const flow of [day[group], day.total]) {
      flow.buy += buy;
      flow.sell += sell;
      flow.net += buy - sell;
    }
    days.set(date, day);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** 每日融資融券餘額 */
export async function getMargin(
  stockId: string,
  startDate: string,
): Promise<MarginDay[]> {
  "use cache";
  cacheLife("hours");

  const rows = await fetchDataset<{
    date: string;
    MarginPurchaseTodayBalance: number;
    MarginPurchaseYesterdayBalance: number;
    ShortSaleTodayBalance: number;
    ShortSaleYesterdayBalance: number;
  }>("TaiwanStockMarginPurchaseShortSale", stockId, startDate);

  return rows.map((row) => ({
    date: row.date,
    marginBalance: row.MarginPurchaseTodayBalance,
    marginChange:
      row.MarginPurchaseTodayBalance - row.MarginPurchaseYesterdayBalance,
    shortBalance: row.ShortSaleTodayBalance,
    shortChange: row.ShortSaleTodayBalance - row.ShortSaleYesterdayBalance,
  }));
}

/** 每日外資持股比率 */
export async function getForeignHolding(
  stockId: string,
  startDate: string,
): Promise<ForeignHoldingDay[]> {
  "use cache";
  cacheLife("hours");

  const rows = await fetchDataset<{
    date: string;
    ForeignInvestmentSharesRatio: number;
  }>("TaiwanStockShareholding", stockId, startDate);

  return rows.map((row) => ({
    date: row.date,
    ratio: row.ForeignInvestmentSharesRatio,
  }));
}

/** 每日本益比；虧損公司沒有本益比（來源為 0），會略過 */
export async function getPer(
  stockId: string,
  startDate: string,
): Promise<PerDay[]> {
  "use cache";
  cacheLife("hours");

  const rows = await fetchDataset<{ date: string; PER: number }>(
    "TaiwanStockPER",
    stockId,
    startDate,
  );

  return rows
    .filter((row) => row.PER > 0)
    .map((row) => ({ date: row.date, per: row.PER }));
}
