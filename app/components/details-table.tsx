/** 可展開的每日明細表；每列第一欄是日期 */
export function DetailsTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <details className="group mt-4 border-t border-line pt-3">
      <summary className="flex list-none items-center gap-1.5 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 12 12"
          aria-hidden
          className="size-3 transition-transform group-open:rotate-90"
        >
          <path
            d="M4 2.5 8 6l-4 3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        每日明細
      </summary>
      <div className="mt-3 max-h-80 overflow-auto">
        <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
          <thead className="sticky top-0 bg-surface text-muted">
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  className="px-3 py-2 font-normal first:pl-0 first:text-left last:pr-1"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                {row.map((cell, i) => (
                  <td
                    key={headers[i]}
                    className="px-3 py-2 first:pl-0 first:text-left first:text-muted last:pr-1"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
