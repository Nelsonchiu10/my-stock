/** 儀表板上的一個區塊 */
export function Panel({
  title,
  action,
  className = "",
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6 ${className}`}
    >
      {title && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
