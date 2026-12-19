import { ApiStatus } from "./api-status";
import { DetailsTable } from "./details-table";
import { Panel } from "./panel";
import { TimeSeriesChart, type ChartPoint } from "./time-series-chart";

const CHART_HEIGHT = 150;

/** 單一指標：最新數值、走勢圖與每日明細 */
export function MetricPanel({
  title,
  points,
  loading,
  error,
  headers,
  rows,
}: {
  title: string;
  points: ChartPoint[];
  loading: boolean;
  error?: string;
  headers: string[];
  rows: string[][]; // 由舊到新
}) {
  const latest = points.at(-1);

  return (
    <Panel>
      <div className="flex items-baseline justify-between gap-2 text-sm text-muted">
        <h3>{title}</h3>
        {latest && <span className="tabular-nums">{latest.date}</span>}
      </div>
      {latest ? (
        <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
          <p className="mb-4 mt-1 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight">
              {latest.text}
            </span>
            <span className="text-sm text-muted">{latest.details?.[0]}</span>
          </p>
          <TimeSeriesChart
            points={points}
            label={`${title}折線圖`}
            height={CHART_HEIGHT}
          />
          <DetailsTable headers={headers} rows={rows.toReversed()} />
        </div>
      ) : (
        <div className="mt-3">
          <ApiStatus loading={loading} error={error} height={CHART_HEIGHT} />
        </div>
      )}
    </Panel>
  );
}
