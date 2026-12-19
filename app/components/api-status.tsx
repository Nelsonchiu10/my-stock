/** 還沒有資料可顯示時的骨架畫面、錯誤或空白訊息；高度與內容相近以避免版面跳動 */
export function ApiStatus({
  loading,
  error,
  height,
  emptyText = "這段期間沒有資料",
}: {
  loading: boolean;
  error?: string;
  height: number;
  emptyText?: string;
}) {
  if (loading) {
    return (
      <div
        role="status"
        className="animate-pulse rounded-xl bg-raised motion-reduce:animate-none"
        style={{ height }}
      >
        <span className="sr-only">載入中</span>
      </div>
    );
  }
  return (
    <div
      role={error ? "alert" : undefined}
      className="flex items-center justify-center rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted"
      style={{ minHeight: height }}
    >
      {error ?? emptyText}
    </div>
  );
}
