import {
  getDailyPrices,
  getForeignHolding,
  getInstitutional,
  getMargin,
  getPer,
} from "./finmind";
import { daysAgo } from "./params";
import { getQuotesWithFallback } from "./quotes";
import type { Quote } from "./types";
import { getNews } from "./yahoo-news";

const toLots = (shares: number) => Math.round(shares / 1000);

/**
 * 彙整一檔股票的目前資訊，供 AI 分析使用。
 * 個別資料抓取失敗時略過並列在 missing；查不到股票時回傳 null。
 */
export async function getStockSnapshot(stockId: string) {
  const quote: Quote | undefined = (await getQuotesWithFallback([stockId]))[0];
  if (!quote) return null;

  const missing: string[] = [];
  async function optional<T>(label: string, promise: Promise<T[]>) {
    try {
      return await promise;
    } catch (error) {
      console.error(`[stock-snapshot] ${label}`, error);
      missing.push(label);
      return [];
    }
  }

  const start = daysAgo(90);
  const [prices, institutional, margin, holding, per, news] = await Promise.all(
    [
      optional("歷史股價", getDailyPrices(stockId, start)),
      optional("三大法人", getInstitutional(stockId, start)),
      optional("融資融券", getMargin(stockId, start)),
      optional("外資持股", getForeignHolding(stockId, start)),
      optional("本益比", getPer(stockId, start)),
      optional("新聞", getNews(stockId)),
    ],
  );
  const closes = prices.map((p) => p.close);
  const pers = per.map((d) => d.per);

  return {
    missing,
    data: {
      stock: { code: quote.code, name: quote.name },
      quote: {
        time: `${quote.date} ${quote.time ?? "收盤"}`,
        price: quote.price,
        change: quote.change,
        changePercent: quote.changePercent,
        previousClose: quote.previousClose,
        open: quote.open,
        high: quote.high,
        low: quote.low,
        volumeLots: toLots(quote.volume),
      },
      price90Days: closes.length
        ? {
            firstClose: closes[0],
            highestClose: Math.max(...closes),
            lowestClose: Math.min(...closes),
          }
        : null,
      recentDailyPrices: prices.slice(-20).map((p) => ({
        date: p.date,
        close: p.close,
        volumeLots: toLots(p.volume),
      })),
      institutionalNetBuyLots: institutional.slice(-10).map((d) => ({
        date: d.date,
        foreign: toLots(d.foreign.net),
        investmentTrust: toLots(d.trust.net),
        dealer: toLots(d.dealer.net),
        total: toLots(d.total.net),
      })),
      marginBalanceLots: margin.slice(-10).map((d) => ({
        date: d.date,
        marginPurchase: d.marginBalance,
        shortSale: d.shortBalance,
      })),
      foreignHoldingPercent: holding.length
        ? { ninetyDaysAgo: holding[0].ratio, latest: holding.at(-1)?.ratio }
        : null,
      peRatio: pers.length
        ? {
            latest: pers.at(-1),
            highest90Days: Math.max(...pers),
            lowest90Days: Math.min(...pers),
          }
        : null,
      news: news.slice(0, 10).map(({ publishedAt, title, summary }) => ({
        publishedAt,
        title,
        summary,
      })),
    },
  };
}
