import type { ReactNode } from 'react';

interface DataTableProps {
  /** Describes the table to screen readers. */
  label: string;
  columns: readonly string[];
  /** The first cell of each row is its heading. */
  rows: readonly { id: string; cells: readonly [ReactNode, ...ReactNode[]] }[];
}

/** Exact figures. Every chart needs one, so no value depends on colour or hovering. */
export function DataTable({ label, columns, rows }: DataTableProps) {
  return (
    <div className="ui-table-box">
      <table className="ui-table" aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells: [heading, ...values] }) => (
            <tr key={id}>
              <th scope="row">{heading}</th>
              {values.map((value, i) => (
                <td key={columns[i + 1]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
