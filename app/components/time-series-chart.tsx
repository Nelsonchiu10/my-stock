"use client";

import { useEffect, useId, useRef, useState } from "react";

export type ChartPoint = {
  date: string; // YYYY-MM-DD
  value: number;
  text: string; // 提示框的主要數值
  details?: string[]; // 提示框的補充說明
};

const MARGIN = { top: 12, right: 16, bottom: 28, left: 56 };
const TOOLTIP_WIDTH = 168;

// 取整齊的刻度（1、2、5 × 10^n），並涵蓋最小與最大值
function niceTicks(min: number, max: number): number[] {
  const raw = (max - min || Math.abs(max) * 0.02 || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5].find((m) => m * power >= raw) ?? 10) * power;
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(6)),
  );
}

/**
 * 每日資料圖表；points 需由舊到新且不可為空。
 * line：折線，適合價格與餘額。bar：以 0 為基準的長條，正紅負綠，適合買賣超。
 */
export function TimeSeriesChart({
  points,
  label,
  kind = "line",
  height = 320,
}: {
  points: ChartPoint[];
  label: string;
  kind?: "line" | "bar";
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const gradientId = useId();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const isBar = kind === "bar";
  const last = points.length - 1;
  const values = points.map((p) => p.value);
  const domain = isBar ? [0, ...values] : values;
  const ticks = niceTicks(Math.min(...domain), Math.max(...domain));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 1);
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  const bottom = MARGIN.top + plotHeight;

  // 長條圖的每一天佔一格、畫在格子中央；折線圖則從左緣畫到右緣
  const band = plotWidth / points.length;
  const barWidth = Math.min(24, Math.max(band - 2, 1));
  const x = (i: number) => {
    if (isBar) return MARGIN.left + (i + 0.5) * band;
    return MARGIN.left + (last === 0 ? 0.5 : i / last) * plotWidth;
  };
  const y = (value: number) =>
    MARGIN.top + ((high - value) / (high - low)) * plotHeight;

  const line = values
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join("");

  // 資料端圓角、基準線端直角
  function barPath(i: number) {
    const [x0, x1] = [x(i) - barWidth / 2, x(i) + barWidth / 2];
    const [base, end] = [y(0), y(values[i])];
    const r = Math.min(4, barWidth / 2, Math.abs(end - base));
    const inner = end < base ? end + r : end - r;
    return `M${x0},${base}V${inner}Q${x0},${end} ${x0 + r},${end}H${x1 - r}Q${x1},${end} ${x1},${inner}V${base}Z`;
  }

  const maxDates = width < 350 ? 2 : width < 500 ? 3 : 5;
  const dateCount = Math.min(maxDates, points.length);
  const dateLabels = Array.from({ length: dateCount }, (_, n) => {
    const i = dateCount === 1 ? 0 : Math.round((n / (dateCount - 1)) * last);
    if (n === 0) return { i, x: MARGIN.left, anchor: "start" as const };
    if (n === dateCount - 1) {
      return { i, x: width - MARGIN.right, anchor: "end" as const };
    }
    return { i, x: x(i), anchor: "middle" as const };
  });

  const index = active === null ? null : Math.min(active, last);
  const point = index === null ? null : points[index];

  function handlePointer(event: React.PointerEvent<HTMLDivElement>) {
    const offset =
      event.clientX -
      event.currentTarget.getBoundingClientRect().left -
      MARGIN.left;
    const nearest = isBar
      ? Math.floor(offset / band)
      : Math.round((offset / plotWidth) * last);
    setActive(Math.min(Math.max(nearest, 0), last));
  }

  function handleKey(event: React.KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(Math.max((index ?? last) + step, 0), last));
  }

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`${label}，可用左右方向鍵查看每日數值`}
      tabIndex={0}
      onPointerMove={handlePointer}
      onPointerDown={handlePointer}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((i) => i ?? last)}
      onBlur={() => setActive(null)}
      onKeyDown={handleKey}
      className="relative touch-pan-y rounded-lg text-xs tabular-nums"
      style={{ height }}
    >
      {width > 0 && (
        <svg width={width} height={height} aria-hidden className="block">
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                className={isBar && tick === 0 ? "stroke-muted" : "stroke-line"}
              />
              <text
                x={MARGIN.left - 8}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted tabular-nums"
              >
                {tick.toLocaleString("zh-TW")}
              </text>
            </g>
          ))}
          {dateLabels.map((d) => (
            <text
              key={d.i}
              x={d.x}
              y={height - 8}
              textAnchor={d.anchor}
              className="fill-muted tabular-nums"
            >
              {points[d.i].date.replaceAll("-", "/")}
            </text>
          ))}

          {isBar ? (
            points.map((p, i) => (
              <path
                key={p.date}
                d={barPath(i)}
                className={`${p.value > 0 ? "fill-up" : "fill-down"} ${
                  index !== null && index !== i ? "opacity-40" : ""
                }`}
              />
            ))
          ) : (
            <>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0"
                    stopColor="var(--series)"
                    stopOpacity={0.18}
                  />
                  <stop offset="1" stopColor="var(--series)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <path
                d={`${line}L${x(last)},${bottom}L${x(0)},${bottom}Z`}
                fill={`url(#${gradientId})`}
              />
              <path
                d={line}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-series"
              />
              {index !== null && (
                <line
                  x1={x(index)}
                  x2={x(index)}
                  y1={MARGIN.top}
                  y2={bottom}
                  className="stroke-muted"
                />
              )}
              <circle
                cx={x(index ?? last)}
                cy={y(values[index ?? last])}
                r={5}
                strokeWidth={2}
                className="fill-series stroke-surface"
              />
            </>
          )}
        </svg>
      )}

      {point && index !== null && width > 0 && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 z-10 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-lg"
          style={{
            width: TOOLTIP_WIDTH,
            left:
              x(index) + 12 + TOOLTIP_WIDTH > width
                ? Math.max(x(index) - 12 - TOOLTIP_WIDTH, 0)
                : x(index) + 12,
          }}
        >
          <div className="text-muted">{point.date}</div>
          <div className="text-base font-semibold">{point.text}</div>
          {point.details?.map((detail) => (
            <div key={detail} className="text-muted">
              {detail}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
