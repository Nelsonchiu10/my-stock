export type Stock = {
  code: string;
  name: string;
  date: string; // YYYY-MM-DD
  // 當日無成交時，價格為 null
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  change: number | null;
  changePercent: number | null;
  volume: number; // 股
  value: number; // 元
};

export type StocksResponse = { total: number; stocks: Stock[] };

export type DailyPrice = {
  date: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  change: number;
  volume: number; // 股
  value: number; // 成交金額，元
};

export type PricesResponse = { stockId: string; prices: DailyPrice[] };

export type ApiError = { error: string };

export type Quote = {
  code: string;
  name: string;
  date: string; // YYYY-MM-DD
  time: string | null; // HH:mm:ss，收盤備援資料沒有時間
  price: number | null;
  // trade：成交價；bid：暫無成交價，以最佳買價代替；daily：即時來源失敗，改用每日收盤行情
  source: "trade" | "bid" | "daily";
  change: number | null;
  changePercent: number | null;
  previousClose: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number; // 股
};

export type QuotesResponse = { marketOpen: boolean; quotes: Quote[] };

// 單位：股；net 正數為買超，負數為賣超
export type InvestorFlow = { buy: number; sell: number; net: number };

export type InstitutionalDay = {
  date: string;
  foreign: InvestorFlow;
  trust: InvestorFlow;
  dealer: InvestorFlow;
  total: InvestorFlow;
};

export type PerDay = { date: string; per: number };

export type PerResponse = { stockId: string; days: PerDay[] };

// 單位：張
export type MarginDay = {
  date: string;
  marginBalance: number;
  marginChange: number;
  shortBalance: number;
  shortChange: number;
};

export type ForeignHoldingDay = { date: string; ratio: number }; // %

export type ChipsResponse = {
  stockId: string;
  // averagePrice：當日成交均價，用來估算買賣金額；沒有股價資料時為 null
  institutional: (InstitutionalDay & { averagePrice: number | null })[];
  margin: MarginDay[];
  foreignHolding: ForeignHoldingDay[];
};

export type NewsItem = {
  title: string;
  link: string;
  summary: string;
  publishedAt: string; // ISO 8601
};

export type NewsResponse = { stockId: string; news: NewsItem[] };

export type WatchedStock = { code: string; name: string };

export type WatchlistResponse = { stocks: WatchedStock[] };

export type AnalysisReason = {
  impact: "bullish" | "bearish";
  title: string;
  detail: string;
};

export type Analysis = {
  verdict: "bullish" | "bearish" | "neutral"; // 利多、利空、中性
  summary: string;
  reasons: AnalysisReason[];
};

export type AnalysisResponse = {
  stockId: string;
  analysis: Analysis;
  model: string;
  analyzedAt: string; // ISO 8601
  missing: string[]; // 抓取失敗、沒有提供給 AI 的資料
};
