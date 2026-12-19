import { cacheLife } from "next/cache";
import type { Quote } from "./types";

// 證交所「基本市況報導」網站使用的介面，並非正式開放 API，格式可能變動
const URL = "https://mis.twse.com.tw/stock/api/getStockInfo.jsp";

type MisRow = {
  c: string; // 代號
  n: string; // 名稱
  d: string; // 日期 YYYYMMDD
  t: string; // 時間 HH:mm:ss
  z: string; // 最近成交價，當下沒有撮合時為 "-"
  trade?: { z?: string };
  b?: string; // 五檔買價，以 _ 分隔
  y: string; // 昨收
  o: string;
  h: string;
  l: string;
  v: string; // 累積成交量（張）
};

function toPrice(text: string | undefined): number | null {
  const value = Number.parseFloat(text ?? "");
  return value > 0 ? value : null;
}

function toQuote(row: MisRow): Quote {
  const volume = (Number.parseInt(row.v, 10) || 0) * 1000;
  const traded = toPrice(row.z) ?? toPrice(row.trade?.z);
  const bid = volume > 0 ? toPrice(row.b?.split("_")[0]) : null;
  const price = traded ?? bid;
  const previousClose = toPrice(row.y);
  const change =
    price !== null && previousClose !== null ? price - previousClose : null;

  return {
    code: row.c,
    name: row.n,
    date: `${row.d.slice(0, 4)}-${row.d.slice(4, 6)}-${row.d.slice(6, 8)}`,
    time: row.t,
    price,
    source: traded === null && bid !== null ? "bid" : "trade",
    change,
    changePercent:
      change !== null && previousClose ? (change / previousClose) * 100 : null,
    previousClose,
    open: toPrice(row.o),
    high: toPrice(row.h),
    low: toPrice(row.l),
    volume,
  };
}

/** 多檔股票的即時報價（上市與上櫃皆可），只對證交所發一次請求 */
export async function getQuotes(stockIds: string[]): Promise<Quote[]> {
  "use cache";
  // 多人同時觀看也只會約每 5 秒向證交所請求一次，避免被限流
  cacheLife({ stale: 0, revalidate: 5, expire: 10 });

  const params = new URLSearchParams({
    ex_ch: stockIds.flatMap((id) => [`tse_${id}.tw`, `otc_${id}.tw`]).join("|"),
    json: "1",
    delay: "0",
  });
  const res = await fetch(`${URL}?${params}`, {
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`MIS responded with ${res.status}`);

  const body: { rtcode: string; rtmessage: string; msgArray?: MisRow[] } =
    await res.json();
  if (body.rtcode !== "0000") throw new Error(`MIS error: ${body.rtmessage}`);

  // 不存在的代號會回傳 c 為空字串的資料列
  return (body.msgArray ?? []).filter((row) => row.c).map(toQuote);
}
