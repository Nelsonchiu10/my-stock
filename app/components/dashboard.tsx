"use client";

import { useState } from "react";
import type {
  AnalysisResponse,
  Quote,
  QuotesResponse,
  WatchedStock,
  WatchlistResponse,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { updateWatchlist } from "@/lib/update-watchlist";
import { AddStockForm } from "./add-stock-form";
import { ApiStatus } from "./api-status";
import { SettingsDialog } from "./settings-dialog";
import { StockDetail } from "./stock-detail";
import { WatchItem } from "./watch-item";

// 盤中每 5 秒更新，其餘時間每分鐘檢查一次
const refreshMs = (data: QuotesResponse | undefined) =>
  data?.marketOpen ? 5_000 : 60_000;

function statusText(quotes: Quote[], marketOpen: boolean) {
  if (quotes.length === 0) return "目前沒有報價";
  if (quotes.some((q) => q.source === "daily")) {
    return `${quotes[0].date} 收盤價（即時報價暫時無法取得）`;
  }
  const latest = quotes
    .map((q) => `${q.date} ${q.time}`)
    .sort()
    .at(-1);
  const bids = quotes.filter((q) => q.source === "bid").map((q) => q.name);
  return [
    `報價時間 ${latest}`,
    marketOpen && "每 5 秒更新",
    bids.length > 0 && `${bids.join("、")}暫無成交價，顯示最佳買價`,
  ]
    .filter(Boolean)
    .join("，");
}

/** 儀表板：左側為追蹤清單，右側為選取股票的詳細資料 */
export function Dashboard() {
  const watchlist = useApi<WatchlistResponse>("/api/watchlist");
  // 新增或移除後，以後端回傳的最新清單為準
  const [updated, setUpdated] = useState<WatchedStock[] | null>(null);
  const stocks = updated ?? watchlist.data?.stocks;

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 依股票代號保留分析結果，切換股票再回來時不必重新付費分析
  const [analyses, setAnalyses] = useState<Record<string, AnalysisResponse>>(
    {},
  );
  const [removeError, setRemoveError] = useState<string | null>(null);
  const selected =
    stocks?.find((s) => s.code === selectedCode) ?? stocks?.[0] ?? null;

  const { data, error } = useApi<QuotesResponse>(
    stocks?.length
      ? `/api/twse/quotes?${new URLSearchParams({
          stockIds: stocks.map((s) => s.code).join(","),
        })}`
      : null,
    refreshMs,
  );
  const quotes = new Map(data?.quotes.map((q) => [q.code, q]));

  async function removeStock(code: string) {
    setRemoveError(null);
    try {
      setUpdated(await updateWatchlist(`/api/watchlist/${code}`, "DELETE"));
    } catch (error) {
      setRemoveError(error instanceof Error ? error.message : "移除失敗");
    }
  }

  return (
    <div className="mx-auto grid max-w-[1760px] lg:grid-cols-[21rem_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col gap-5 px-4 pb-1 pt-5 sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-line lg:px-4 lg:py-6">
        <header className="px-1">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-semibold tracking-tight">
              我的股票摘要站
            </h1>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="設定"
              title="設定"
              className="-mr-1 flex size-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
            >
              <svg
                viewBox="0 0 20 20"
                aria-hidden
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <path d="M3 6h7m4 0h3M3 14h3m4 0h7" />
                <circle cx="12" cy="6" r="2" />
                <circle cx="8" cy="14" r="2" />
              </svg>
            </button>
          </div>
          {data && (
            <div className="mt-1 text-sm tabular-nums text-muted">
              <span className="flex items-center gap-2 text-sm text-muted">
                <span
                  aria-hidden
                  className={`size-2 rounded-full ${data.marketOpen ? "bg-series" : "bg-muted/50"}`}
                />
                {data.marketOpen ? "盤中" : "非交易時段"}
              </span>
              <p className="mt-0.5">
                {statusText(data.quotes, data.marketOpen)}
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-1 text-sm text-up">
              {data ? "更新失敗，目前顯示的是上一次的報價" : error}
            </p>
          )}
        </header>

        {stocks && (
          <AddStockForm
            onAdded={(stocks, code) => {
              setUpdated(stocks);
              setSelectedCode(code);
            }}
          />
        )}
        {removeError && (
          <p role="alert" className="px-1 text-sm text-up">
            {removeError}
          </p>
        )}

        {stocks ? (
          <ul
            aria-label="追蹤清單"
            className="-mx-4 flex gap-2 overflow-x-auto max-lg:[scrollbar-width:none] px-4 pb-3 sm:-mx-6 sm:px-6 lg:-mx-2 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:px-2"
          >
            {stocks.map((stock) => (
              <WatchItem
                key={stock.code}
                code={stock.code}
                name={stock.name}
                quote={quotes.get(stock.code)}
                selected={stock.code === selected?.code}
                onSelect={() => setSelectedCode(stock.code)}
                onRemove={() => removeStock(stock.code)}
              />
            ))}
          </ul>
        ) : (
          <ApiStatus
            loading={watchlist.loading}
            error={watchlist.error}
            height={120}
          />
        )}
      </aside>

      <main className="min-w-0 px-4 pb-8 pt-2 sm:px-6 lg:py-6">
        {selected && (
          // key：換股票時重新建立，避免短暫顯示前一檔的數字
          <StockDetail
            key={selected.code}
            code={selected.code}
            name={selected.name}
            quote={quotes.get(selected.code)}
            days={days}
            onDaysChange={setDays}
            analysis={analyses[selected.code]}
            onAnalysis={(result) =>
              setAnalyses((current) => ({
                ...current,
                [result.stockId]: result,
              }))
            }
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
        {stocks?.length === 0 && (
          <div className="flex min-h-80 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-center">
            <p className="text-lg font-semibold">還沒有追蹤的股票</p>
            <p className="text-muted">輸入股票代號，例如 2330，加入第一檔</p>
          </div>
        )}
        {settingsOpen && (
          <SettingsDialog onClose={() => setSettingsOpen(false)} />
        )}
        <footer className="mt-6 text-sm text-muted">
          資料來源：臺灣證券交易所、FinMind、Yahoo 股市
        </footer>
      </main>
    </div>
  );
}
