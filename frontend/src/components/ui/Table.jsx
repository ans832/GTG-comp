export default function Table({
  columns,
  data,
  keyField = '_id',
  emptyMessage = 'No records available.',
  footerRow = null,
}) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-[#d4d4d0] rounded-sm px-4 py-8 text-center text-sm text-[#555555]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#d4d4d0] rounded-sm overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-3 py-2 text-left font-semibold text-[#1a1a1a] whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={row[keyField] || idx}
              className="border-b border-[#e6e6e2] last:border-b-0 hover:bg-[#fafaf8]"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-3 py-2 text-[#1a1a1a] ${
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
            <tr className="bg-[#f2f2ef] border-t-2 border-[#c8c8c2] font-bold text-[#1a1a1a]">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-3 py-2 ${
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
  );
}
