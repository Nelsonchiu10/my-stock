import { XMLParser } from "fast-xml-parser";
import { cacheLife } from "next/cache";
import type { NewsItem } from "./types";

const URL = "https://tw.stock.yahoo.com/rss";

type RssItem = {
  title?: string;
  link?: string;
  description?: string;
  pubDate?: string;
};

// parseTagValue: false 讓純數字的標題維持字串；isArray 讓只有一則新聞時也是陣列
const parser = new XMLParser({
  parseTagValue: false,
  isArray: (name) => name === "item",
});

async function fetchFeed(symbol: string): Promise<NewsItem[]> {
  const res = await fetch(`${URL}?${new URLSearchParams({ s: symbol })}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Yahoo RSS responded with ${res.status}`);

  const channel = parser.parse(await res.text())?.rss?.channel;
  if (!channel) throw new Error("Yahoo RSS returned an unexpected format");

  const items: RssItem[] = channel.item ?? [];
  return items.flatMap(({ title, link, description, pubDate }) => {
    const time = Date.parse(pubDate ?? "");
    // 連結會直接放進 <a href>，只接受 https
    if (!title || !link?.startsWith("https://") || Number.isNaN(time)) {
      return [];
    }
    return {
      title,
      link,
      summary: description ?? "",
      publishedAt: new Date(time).toISOString(),
    };
  });
}

/** Yahoo 股市的個股相關新聞，由新到舊 */
export async function getNews(stockId: string): Promise<NewsItem[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 }); // RSS 標示每 5 分鐘更新

  // 上市為 .TW、上櫃為 .TWO；代號不符時 Yahoo 會回傳空清單
  let news = await fetchFeed(`${stockId}.TW`);
  if (news.length === 0) news = await fetchFeed(`${stockId}.TWO`);
  return news.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
