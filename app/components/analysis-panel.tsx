"use client";

import { useState } from "react";
import type { AnalysisReason, AnalysisResponse } from "@/lib/types";
import { useOpenAIKey } from "@/lib/use-openai-key";
import { Panel } from "./panel";

// 台股慣例：紅色為多、綠色為空
const VERDICTS = {
  bullish: { label: "利多", className: "text-up" },
  bearish: { label: "利空", className: "text-down" },
  neutral: { label: "中性", className: "text-ink" },
};

const time = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** AI 利多利空分析；費用由使用者支付，所以只在按下按鈕時執行 */
export function AnalysisPanel({
  stockId,
  result,
  onResult,
  onOpenSettings,
}: {
  stockId: string;
  result?: AnalysisResponse;
  onResult: (result: AnalysisResponse) => void;
  onOpenSettings: () => void;
}) {
  const apiKey = useOpenAIKey();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/openai/analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ stockId }),
      }).catch(() => null);
      const body = await res?.json().catch(() => null);
      if (!res?.ok || !body) {
        throw new Error(body?.error ?? "連線失敗，請稍後再試");
      }
      onResult(body);
    } catch (error) {
      setError(error instanceof Error ? error.message : "分析失敗");
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel
      title="AI 利多利空分析"
      action={
        <button
          type="button"
          onClick={apiKey ? analyze : onOpenSettings}
          disabled={pending}
          className="rounded-lg bg-ink px-4 py-1.5 text-sm font-medium text-canvas transition-opacity disabled:opacity-35"
        >
          {!apiKey
            ? "設定 API key"
            : pending
              ? "分析中…"
              : result
                ? "重新分析"
                : "開始分析"}
        </button>
      }
    >
      {error && (
        <p role="alert" className="mb-4 text-sm text-up">
          {error}
        </p>
      )}
      <div aria-live="polite" aria-busy={pending}>
        {result ? (
          <Result result={result} faded={pending} />
        ) : pending ? (
          <p className="animate-pulse text-sm text-muted motion-reduce:animate-none">
            AI 正在閱讀股價、籌碼、本益比與新聞，可能需要一點時間
          </p>
        ) : (
          <p className="text-sm text-muted">
            {apiKey
              ? "根據目前的股價、籌碼、本益比與新聞，判斷偏向利多或利空並說明原因。每次分析都會使用你的 OpenAI 額度。"
              : "輸入你自己的 OpenAI API key 後，就能判斷這檔股票目前偏向利多或利空，並說明原因。"}
          </p>
        )}
      </div>
    </Panel>
  );
}

function Result({
  result,
  faded,
}: {
  result: AnalysisResponse;
  faded: boolean;
}) {
  const { analysis, missing } = result;
  const verdict = VERDICTS[analysis.verdict];

  return (
    <div className={`transition-opacity ${faded ? "opacity-50" : ""}`}>
      <div className="flex flex-col gap-x-8 gap-y-3 sm:flex-row sm:items-center">
        <p
          className={`shrink-0 text-4xl font-semibold tracking-tight ${verdict.className}`}
        >
          {verdict.label}
        </p>
        <p className="max-w-[70ch] leading-relaxed">{analysis.summary}</p>
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
        <Reasons impact="bullish" reasons={analysis.reasons} />
        <Reasons impact="bearish" reasons={analysis.reasons} />
      </div>
      <p className="mt-6 border-t border-line pt-3 text-sm text-muted">
        {missing.length > 0 && `未納入（抓取失敗）：${missing.join("、")}。`}由{" "}
        {result.model} 於 {time.format(new Date(result.analyzedAt))}{" "}
        產生，內容可能有誤，不構成投資建議。
      </p>
    </div>
  );
}

function Reasons({
  impact,
  reasons,
}: {
  impact: AnalysisReason["impact"];
  reasons: AnalysisReason[];
}) {
  const items = reasons.filter((r) => r.impact === impact);
  const { label, className } = VERDICTS[impact];

  return (
    <div>
      <h4 className={`text-sm font-medium ${className}`}>{label}因素</h4>
      {items.length > 0 ? (
        <ul className="mt-2 grid gap-4">
          {items.map((reason) => (
            <li key={reason.title}>
              <p className="font-medium">{reason.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">
                {reason.detail}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">沒有明顯的{label}因素</p>
      )}
    </div>
  );
}
