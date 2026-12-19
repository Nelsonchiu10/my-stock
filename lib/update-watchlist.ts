import type { WatchedStock } from "./types";

/** 從瀏覽器新增或移除追蹤股票，回傳最新清單；失敗時丟出可直接顯示的訊息 */
export async function updateWatchlist(
  url: string,
  method: "POST" | "DELETE",
  payload?: { code: string },
): Promise<WatchedStock[]> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: payload && JSON.stringify(payload),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body) {
    throw new Error(body?.error ?? "連線失敗，請稍後再試");
  }
  return body.stocks;
}
