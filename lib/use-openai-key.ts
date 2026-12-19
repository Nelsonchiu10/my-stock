"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "openai-api-key";
const CHANGE_EVENT = "openai-api-key-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange); // 其他分頁的變更
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 使用者自己的 OpenAI API key，只存在這個瀏覽器的 localStorage */
export function useOpenAIKey(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => null,
  );
}

export function saveOpenAIKey(key: string | null) {
  if (key) localStorage.setItem(STORAGE_KEY, key);
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
