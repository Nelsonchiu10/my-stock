"use client";

import { useState } from "react";
import {
  changeColor,
  formatInteger,
  formatPrice,
  formatSigned,
  formatSignedInteger,
} from "@/lib/format";
import type { ChipsResponse } from "@/lib/types";
import { ApiStatus } from "./api-status";
import { DetailsTable } from "./details-table";
import { Panel } from "./panel";
import { Segmented } from "./segmented";
import { TimeSeriesChart } from "./time-series-chart";

type Day = ChipsResponse["institutional"][number];
type Unit = "lots" | "amount";

const INVESTORS = [
  { key: "total", label: "三大法人合計" },
  { key: "foreign", label: "外資" },
  { key: "trust", label: "投信" },
  { key: "dealer", label: "自營商" },
] as const;

const UNITS: { value: Unit; label: string }[] = [
  { value: "lots", label: "張數" },
  { value: "amount", label: "金額（估算）" },
];

const CHART_HEIGHT = 300;

/** 三大法人買進、賣出與買賣超；點選左側法人可切換圖表 */
export function InstitutionalPanel({
  days,
  loading,
  error,
}: {
  days: Day[];
  loading: boolean;
  error?: string;
}) {
  const [investor, setInvestor] = useState<(typeof INVESTORS)[number]>(
    INVESTORS[0],
  );
  const [unit, setUnit] = useState<Unit>("lots");

  const isAmount = unit === "amount";
  const unitName = isAmount ? "億元" : "張";
  // 金額需要當日均價，沒有股價的日子無法估算
  const shown = isAmount ? days.filter((d) => d.averagePrice !== null) : days;
  const latest = shown.at(-1);

  const toUnit = (day: Day, shares: number) =>
    isAmount ? (shares * (day.averagePrice ?? 0)) / 1e8 : shares / 1000;
  const format = (day: Day, shares: number) =>
    (isAmount ? formatPrice : formatInteger)(toUnit(day, shares));
  const formatNet = (day: Day, shares: number) =>
    (isAmount ? formatSigned : formatSignedInteger)(toUnit(day, shares));

  return (
    <Panel
      title="三大法人買賣"
      action={
        <Segmented
          label="單位"
          options={UNITS}
          value={unit}
          onChange={setUnit}
        />
      }
    >
      {!latest ? (
        <ApiStatus loading={loading} error={error} height={CHART_HEIGHT} />
      ) : (
        <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
          <div className="grid gap-6 xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-8">
            <div>
              <p className="mb-2 px-3 text-sm text-muted">
                {latest.date}，單位：{unitName}
              </p>
              <div className="grid gap-1">
                {INVESTORS.map((item) => {
                  const flow = latest[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={item.key === investor.key}
                      onClick={() => setInvestor(item)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        item.key === investor.key
                          ? "bg-raised"
                          : "hover:bg-raised/60"
                      }`}
                    >
                      <span>
                        <span className="block font-medium">{item.label}</span>
                        <span className="block text-sm tabular-nums text-muted">
                          買 {format(latest, flow.buy)}
                          <span className="ml-2">
                            賣 {format(latest, flow.sell)}
                          </span>
                        </span>
                      </span>
                      <span
                        className={`text-xl font-semibold tabular-nums ${changeColor(flow.net)}`}
                      >
                        {formatNet(latest, flow.net)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="min-w-0">
              <p className="mb-2 flex flex-wrap gap-x-4 text-sm text-muted">
                <span>
                  {investor.label}每日買賣超（{unitName}）
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-sm bg-up" />
                  買超
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-sm bg-down" />
                  賣超
                </span>
              </p>
              <TimeSeriesChart
                kind="bar"
                height={CHART_HEIGHT}
                label={`${investor.label}每日買賣超長條圖`}
                points={shown.map((d) => {
                  const flow = d[investor.key];
                  return {
                    date: d.date,
                    value: toUnit(d, flow.net),
                    text: `${formatNet(d, flow.net)} ${unitName}`,
                    details: [
                      `買進 ${format(d, flow.buy)}`,
                      `賣出 ${format(d, flow.sell)}`,
                    ],
                  };
                })}
              />
            </div>
          </div>
          {isAmount && (
            <p className="mt-3 text-sm text-muted">
              金額以股數 × 當日成交均價估算，非官方公布數字
            </p>
          )}
          <DetailsTable
            headers={[
              "日期",
              `${investor.label}買進（${unitName}）`,
              `賣出（${unitName}）`,
              `買賣超（${unitName}）`,
            ]}
            rows={shown.toReversed().map((d) => {
              const flow = d[investor.key];
              return [
                d.date,
                format(d, flow.buy),
                format(d, flow.sell),
                formatNet(d, flow.net),
              ];
            })}
          />
        </div>
      )}
    </Panel>
  );
}
