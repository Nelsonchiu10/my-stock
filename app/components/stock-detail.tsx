"use client";

import { formatInteger, formatPrice, formatSignedInteger } from "@/lib/format";
import type {
  AnalysisResponse,
  ChipsResponse,
  PerResponse,
  Quote,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AnalysisPanel } from "./analysis-panel";
import { InstitutionalPanel } from "./institutional-panel";
import { MetricPanel } from "./metric-panel";
import { News } from "./news";
import { PricePanel } from "./price-panel";

/** 選取股票的詳細資料；股價、籌碼與本益比共用同一個期間 */
export function StockDetail({
  code,
  name,
  quote,
  days,
  onDaysChange,
  analysis,
  onAnalysis,
  onOpenSettings,
}: {
  code: string;
  name: string;
  quote?: Quote;
  days: number;
  onDaysChange: (days: number) => void;
  analysis?: AnalysisResponse;
  onAnalysis: (analysis: AnalysisResponse) => void;
  onOpenSettings: () => void;
}) {
  const params = new URLSearchParams({ stockId: code, days: String(days) });
  const chips = useApi<ChipsResponse>(`/api/finmind/chips?${params}`);
  const per = useApi<PerResponse>(`/api/finmind/per?${params}`);

  const margin = chips.data?.margin ?? [];
  const holding = chips.data?.foreignHolding ?? [];
  const perDays = per.data?.days ?? [];
  const chipsStatus = { loading: chips.loading, error: chips.error };

  return (
    <div className="grid gap-4 sm:gap-5">
      <PricePanel
        code={code}
        name={name}
        quote={quote}
        days={days}
        onDaysChange={onDaysChange}
      />
      <AnalysisPanel
        stockId={code}
        result={analysis}
        onResult={onAnalysis}
        onOpenSettings={onOpenSettings}
      />
      <InstitutionalPanel
        days={chips.data?.institutional ?? []}
        {...chipsStatus}
      />
      <div className="grid items-start gap-4 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-4">
        <MetricPanel
          title="本益比（倍）"
          loading={per.loading}
          error={per.error}
          points={perDays.map((d) => ({
            date: d.date,
            value: d.per,
            text: formatPrice(d.per),
          }))}
          headers={["日期", "本益比"]}
          rows={perDays.map((d) => [d.date, formatPrice(d.per)])}
        />
        <MetricPanel
          title="外資持股比率"
          {...chipsStatus}
          points={holding.map((d) => ({
            date: d.date,
            value: d.ratio,
            text: `${d.ratio.toFixed(2)}%`,
          }))}
          headers={["日期", "持股比率"]}
          rows={holding.map((d) => [d.date, `${d.ratio.toFixed(2)}%`])}
        />
        <MetricPanel
          title="融資餘額（張）"
          {...chipsStatus}
          points={margin.map((d) => ({
            date: d.date,
            value: d.marginBalance,
            text: formatInteger(d.marginBalance),
            details: [`較前日 ${formatSignedInteger(d.marginChange)}`],
          }))}
          headers={["日期", "餘額", "增減"]}
          rows={margin.map((d) => [
            d.date,
            formatInteger(d.marginBalance),
            formatSignedInteger(d.marginChange),
          ])}
        />
        <MetricPanel
          title="融券餘額（張）"
          {...chipsStatus}
          points={margin.map((d) => ({
            date: d.date,
            value: d.shortBalance,
            text: formatInteger(d.shortBalance),
            details: [`較前日 ${formatSignedInteger(d.shortChange)}`],
          }))}
          headers={["日期", "餘額", "增減"]}
          rows={margin.map((d) => [
            d.date,
            formatInteger(d.shortBalance),
            formatSignedInteger(d.shortChange),
          ])}
        />
      </div>
      <News stockId={code} />
    </div>
  );
}
