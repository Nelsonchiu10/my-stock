"use client";

import { useState } from "react";
import type { WatchedStock } from "@/lib/types";
import { updateWatchlist } from "@/lib/update-watchlist";

/** 輸入股票代號，加入追蹤清單 */
export function AddStockForm({
  onAdded,
}: {
  onAdded: (stocks: WatchedStock[], code: string) => void;
}) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed || pending) return;

    setPending(true);
    setError(null);
    try {
      const stocks = await updateWatchlist("/api/watchlist", "POST", {
        code: trimmed,
      });
      setCode("");
      onAdded(stocks, trimmed);
    } catch (error) {
      setError(error instanceof Error ? error.message : "加入失敗");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex rounded-xl border border-line bg-surface p-1 focus-within:border-series">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="輸入股票代號"
          aria-label="股票代號"
          aria-invalid={error !== null}
          maxLength={6}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent px-3 py-1.5 outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="rounded-lg bg-ink px-4 py-1.5 text-sm font-medium text-canvas transition-opacity disabled:opacity-35"
        >
          {pending ? "加入中" : "加入"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 px-1 text-sm text-up">
          {error}
        </p>
      )}
    </form>
  );
}
