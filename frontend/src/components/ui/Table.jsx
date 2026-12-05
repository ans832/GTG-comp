export default function Table({
  columns,
  data,
  keyField = '_id',
  emptyMessage = 'No records available.',
  footerRow = null,
}) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-6 py-12 text-center text-sm text-[#64748B]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {data.map((row, idx) => (
              <tr
                key={row[keyField] || idx}
                className="hover:bg-[#F8FAFC] transition-colors duration-100"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-[#0F172A] ${
                      col.align === 'right'
                        ? 'text-right tabular-nums'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    }`}
                  >
                    {col.render ? col.render(row, idx) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footerRow && (
            <tfoot>
              <tr className="bg-[#F8FAFC] border-t border-[#E2E8F0] font-semibold text-[#0F172A]">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 ${
                      col.align === 'right'
                        ? 'text-right tabular-nums'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    }`}
                  >
                    {footerRow[col.key] ?? ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
