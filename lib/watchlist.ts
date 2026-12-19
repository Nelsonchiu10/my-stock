import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { connectToDatabase } from "./mongodb";
import { MAX_STOCKS } from "./params";
import type { WatchedStock } from "./types";

// 第一次使用時寫入資料庫的預設清單，之後以資料庫內容為準
const DEFAULT_STOCKS: WatchedStock[] = [
  { code: "2330", name: "台積電" },
  { code: "2317", name: "鴻海" },
  { code: "2454", name: "聯發科" },
  { code: "2308", name: "台達電" },
  { code: "2382", name: "廣達" },
];

// 目前沒有登入功能，所有人共用同一份清單
const WATCHLIST_ID = "default";

const watchlistSchema = new Schema(
  {
    _id: { type: String, required: true },
    stocks: [
      {
        _id: false,
        code: { type: String, required: true },
        name: { type: String, required: true },
      },
    ],
  },
  { timestamps: true },
);

type WatchlistDocument = InferSchemaType<typeof watchlistSchema>;

// 開發模式熱更新會重複執行此檔，已註冊過的 model 要沿用
const Watchlist =
  (mongoose.models.Watchlist as Model<WatchlistDocument> | undefined) ??
  mongoose.model<WatchlistDocument>("Watchlist", watchlistSchema);

const toStocks = (stocks: WatchedStock[]): WatchedStock[] =>
  stocks.map(({ code, name }) => ({ code, name }));

export async function getWatchlist(): Promise<WatchedStock[]> {
  await connectToDatabase();
  const watchlist = await Watchlist.findOneAndUpdate(
    { _id: WATCHLIST_ID },
    { $setOnInsert: { stocks: DEFAULT_STOCKS } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return toStocks(watchlist.stocks);
}

/** 加入股票；已在清單中或清單已滿時回傳 null */
export async function addToWatchlist(
  stock: WatchedStock,
): Promise<WatchedStock[] | null> {
  await getWatchlist(); // 確保清單已建立
  // 條件與寫入在同一個操作完成，同時送出多次也不會重複或超過上限
  const watchlist = await Watchlist.findOneAndUpdate(
    {
      _id: WATCHLIST_ID,
      "stocks.code": { $ne: stock.code },
      [`stocks.${MAX_STOCKS - 1}`]: { $exists: false },
    },
    { $push: { stocks: stock } },
    { returnDocument: "after" },
  ).lean();
  return watchlist && toStocks(watchlist.stocks);
}

export async function removeFromWatchlist(
  code: string,
): Promise<WatchedStock[]> {
  await connectToDatabase();
  const watchlist = await Watchlist.findOneAndUpdate(
    { _id: WATCHLIST_ID },
    { $pull: { stocks: { code } } },
    { returnDocument: "after" },
  ).lean();
  return watchlist ? toStocks(watchlist.stocks) : getWatchlist();
}
