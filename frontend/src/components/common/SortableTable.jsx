export default function SortableTable({
  columns,
  data,
  sortBy,
  sortOrder,
  onSort,
  emptyMessage = 'No records found.',
  keyField = 'id',
}) {
  const handleSortClick = (colKey) => {
    if (!onSort) return;
    if (sortBy === colKey) {
      onSort(colKey, sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      onSort(colKey, 'ASC');
    }
  };

  if (!data || data.length === 0) {
    return (
      <div className="table-wrapper">
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>
                {col.sortable ? (
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => handleSortClick(col.key)}
                  >
                    <span>{col.label}</span>
                    <span className="sort-indicator">
                      {sortBy === col.key ? (sortOrder === 'ASC' ? '▲' : '▼') : '⇅'}
                    </span>
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row[keyField]}>
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
