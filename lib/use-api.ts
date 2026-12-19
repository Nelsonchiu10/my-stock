"use client";

import { useEffect, useState } from "react";

type Result<T> = { url: string; data?: T; error?: string };

/**
 * 呼叫自己的後端 API；url 改變時取消舊請求並重新抓取，url 為 null 時不抓取。
 * 傳入 refreshMs 可定時更新，它會依最新資料決定下次間隔（請定義在元件外，保持參考不變）。
 */
export function useApi<T>(
  url: string | null,
  refreshMs?: (data: T | undefined) => number,
) {
  const [result, setResult] = useState<Result<T> | null>(null);

  useEffect(() => {
    if (url === null) return;
    const apiUrl = url;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let latest: T | undefined;

    async function load() {
      try {
        const res = await fetch(apiUrl, { signal });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        if (signal.aborted) return;
        latest = body;
        setResult({ url: apiUrl, data: body });
      } catch (error) {
        if (signal.aborted) return;
        const message = error instanceof Error ? error.message : "";
        // 定時更新失敗時保留上一筆資料
        setResult({
          url: apiUrl,
          data: latest,
          error: message || "發生錯誤，請稍後再試",
        });
      }
      if (refreshMs) timer = setTimeout(refresh, refreshMs(latest));
    }

    // 分頁在背景時不發請求，每秒檢查是否已回到前景
    function refresh() {
      if (document.hidden) timer = setTimeout(refresh, 1000);
      else load();
    }

    load();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, refreshMs]);

  return {
    data: result?.data,
    error: result?.error,
    loading: url !== null && result?.url !== url,
  };
}
