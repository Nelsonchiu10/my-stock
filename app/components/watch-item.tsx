"use client";

import { changeColor, formatPrice, formatSigned } from "@/lib/format";
import type { PricesResponse, Quote } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** 追蹤清單中的一檔股票：近一個月走勢與即時股價 */
export function WatchItem({
  code,
  name,
  quote,
  selected,
  onSelect,
  onRemove,
}: {
  code: string;
  name: string;
  quote?: Quote;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { data } = useApi<PricesResponse>(
    `/api/finmind/prices?${new URLSearchParams({ stockId: code, days: "30" })}`,
  );
  const percent = quote?.changePercent ?? null;

  return (
    <li
      className={`group relative w-72 shrink-0 rounded-xl border transition-colors lg:w-auto ${
        selected
          ? "border-line bg-surface shadow-sm"
          : "border-line hover:bg-raised lg:border-transparent"
      }`}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="grid w-full grid-cols-[minmax(0,1fr)_3.5rem_5.5rem] items-center gap-3 rounded-xl py-3 pl-4 pr-9 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium">{name}</span>
          <span className="block text-sm text-muted">{code}</span>
        </span>
        <Sparkline values={data?.prices.map((p) => p.close) ?? []} />
        <span className="text-right tabular-nums">
          <span className="block font-medium">
            {formatPrice(quote?.price ?? null)}
          </span>
          <span className={`block text-sm ${changeColor(percent)}`}>
            {formatSigned(percent)}
            {percent !== null && "%"}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`移除 ${name} ${code}`}
        title="從追蹤清單移除"
        className="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-xl text-muted transition-opacity hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 pointer-fine:opacity-0"
      >
        <svg viewBox="0 0 12 12" aria-hidden className="size-3">
          <path
            d="m2 2 8 8m0-8-8 8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </li>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map(
      (v, i) =>
        `${(i / (values.length - 1)) * 100},${30 - ((v - min) / range) * 28}`,
    )
    .join(" ");

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden
      className="h-7 w-full"
    >
      {values.length > 1 && (
        <polyline
          points={points}
          fill="none"
          strokeWidth={1.5}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-muted"
        />
      )}
    </svg>
  );
}
