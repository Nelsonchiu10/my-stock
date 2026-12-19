"use client";

import type { NewsResponse } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ApiStatus } from "./api-status";
import { Panel } from "./panel";

const MAX_ITEMS = 10;

const refreshMs = () => 5 * 60_000;

const dateTime = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 個股相關新聞，資料來自 /api/yahoo/news */
export function News({ stockId }: { stockId: string }) {
  const { data, error, loading } = useApi<NewsResponse>(
    `/api/yahoo/news?${new URLSearchParams({ stockId })}`,
    refreshMs,
  );
  const news = data?.news.slice(0, MAX_ITEMS) ?? [];

  return (
    <Panel title="相關新聞">
      {news.length > 0 ? (
        <ul className="grid gap-x-10 lg:grid-cols-2">
          {news.map((item) => (
            <li key={item.link} className="min-w-0 border-t border-line py-4">
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-sm"
              >
                <span className="font-medium leading-snug underline-offset-4 group-hover:underline">
                  {item.title}
                </span>
                <span className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                  {item.summary}
                </span>
                <time
                  dateTime={item.publishedAt}
                  className="mt-1.5 block text-sm tabular-nums text-muted"
                >
                  {dateTime.format(new Date(item.publishedAt))}
                </time>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <ApiStatus
          loading={loading}
          error={error}
          height={320}
          emptyText="目前沒有相關新聞"
        />
      )}
    </Panel>
  );
}
