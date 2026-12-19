"use client";

import {
  changeColor,
  formatLots,
  formatPrice,
  formatSigned,
} from "@/lib/format";
import type { PricesResponse, Quote } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ApiStatus } from "./api-status";
import { DetailsTable } from "./details-table";
import { Panel } from "./panel";
import { Segmented } from "./segmented";
import { TimeSeriesChart } from "./time-series-chart";

const RANGES = [
  { value: 30, label: "1 個月" },
  { value: 90, label: "3 個月" },
  { value: 365, label: "1 年" },
];

const CHART_HEIGHT = 340;

/** 即時股價與歷史收盤價；期間按鈕同時控制頁面上的其他圖表 */
export function PricePanel({
  code,
  name,
  quote,
  days,
  onDaysChange,
}: {
  code: string;
  name: string;
  quote?: Quote;
  days: number;
  onDaysChange: (days: number) => void;
}) {
  const params = new URLSearchParams({ stockId: code, days: String(days) });
  const { data, error, loading } = useApi<PricesResponse>(
    `/api/finmind/prices?${params}`,
  );
  const prices = data?.prices ?? [];

  const change = quote?.change ?? null;
  const arrow = !change ? "" : change > 0 ? "▲ " : "▼ ";
  const stats = [
    ["開盤", formatPrice(quote?.open ?? null)],
    ["最高", formatPrice(quote?.high ?? null)],
    ["最低", formatPrice(quote?.low ?? null)],
    ["昨收", formatPrice(quote?.previousClose ?? null)],
    ["成交量", quote ? `${formatLots(quote.volume)} 張` : "—"],
  ];

  return (
    <Panel>
      <h2 className="text-lg font-semibold">
        {name}
        <span className="ml-2 font-normal text-muted">{code}</span>
      </h2>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <span className="text-5xl font-semibold tracking-tight sm:text-6xl">
            {formatPrice(quote?.price ?? null)}
          </span>
          <span className={`text-lg font-medium ${changeColor(change)}`}>
            {arrow}
            {formatSigned(change)}
            {quote?.changePercent != null && (
              <span className="ml-2">{formatSigned(quote.changePercent)}%</span>
            )}
          </span>
        </div>
        <dl className="flex flex-wrap gap-x-7 gap-y-3 tabular-nums">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm text-muted">歷史收盤價</h3>
        <Segmented
          label="資料期間"
          options={RANGES}
          value={days}
          onChange={onDaysChange}
        />
      </div>
      {prices.length > 0 ? (
        <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
          <TimeSeriesChart
            height={CHART_HEIGHT}
            label="歷史收盤價折線圖"
            points={prices.map((p) => ({
              date: p.date,
              value: p.close,
              text: formatPrice(p.close),
              details: [
                `漲跌 ${formatSigned(p.change)}`,
                `成交量 ${formatLots(p.volume)} 張`,
              ],
            }))}
          />
          <DetailsTable
            headers={[
              "日期",
              "開盤",
              "最高",
              "最低",
              "收盤",
              "漲跌",
              "成交量（張）",
            ]}
            rows={prices
              .toReversed()
              .map((p) => [
                p.date,
                formatPrice(p.open),
                formatPrice(p.high),
                formatPrice(p.low),
                formatPrice(p.close),
                formatSigned(p.change),
                formatLots(p.volume),
              ])}
          />
        </div>
      ) : (
        <ApiStatus loading={loading} error={error} height={CHART_HEIGHT} />
      )}
    </Panel>
  );
}
