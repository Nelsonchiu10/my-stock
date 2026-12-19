"use client";

import { useEffect, useRef, useState } from "react";
import { saveOpenAIKey, useOpenAIKey } from "@/lib/use-openai-key";

/** 設定視窗：輸入、更換或移除 OpenAI API key */
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const savedKey = useOpenAIKey();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const key = draft.trim();
    // 金鑰會放進 HTTP 標頭，只能是不含空白的英數符號
    if (!/^sk-[\x21-\x7e]+$/.test(key)) {
      setError("API key 格式不正確，應該以 sk- 開頭且不含空白");
      return;
    }
    saveOpenAIKey(key);
    ref.current?.close();
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <h2 id="settings-title" className="text-lg font-semibold">
        設定
      </h2>
      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor="openai-key" className="font-medium">
          OpenAI API key
        </label>
        <p className="mt-1 text-sm text-muted">
          {savedKey
            ? `已儲存，結尾為 ${savedKey.slice(-4)}。輸入新的金鑰可以更換。`
            : "AI 分析會使用你自己的金鑰，費用由你的 OpenAI 帳戶支付。"}
        </p>
        <input
          id="openai-key"
          type="password"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          placeholder="sk-..."
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error !== null}
          className="mt-3 w-full rounded-lg border border-line bg-canvas px-3 py-2 placeholder:text-muted"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-up">
            {error}
          </p>
        )}
        <p className="mt-3 text-sm leading-relaxed text-muted">
          金鑰只存在這個瀏覽器，分析時經由本站伺服器轉送給
          OpenAI，伺服器不會儲存。請勿在共用電腦上儲存。
          <a
            href="https://platform.openai.com/api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 text-ink underline underline-offset-4"
          >
            取得金鑰
          </a>
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          {savedKey && (
            <button
              type="button"
              onClick={() => saveOpenAIKey(null)}
              className="mr-auto rounded-lg py-2 text-sm text-up hover:underline"
            >
              移除金鑰
            </button>
          )}
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="rounded-lg px-4 py-2 text-sm text-muted hover:text-ink"
          >
            關閉
          </button>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-canvas transition-opacity disabled:opacity-35"
          >
            儲存
          </button>
        </div>
      </form>
    </dialog>
  );
}
