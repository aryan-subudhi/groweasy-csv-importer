'use client';

import { useRef, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { CSVData } from '@/types';

/** Props for PreviewTable */
interface PreviewTableProps {
  /** Parsed CSV data to display */
  data: CSVData;
}

/**
 * Virtualized data preview table for large CSV files.
 * Uses @tanstack/react-virtual for efficient rendering of 100k+ rows.
 * Features sticky headers, row numbering, alternating row colors,
 * and horizontal scrolling.
 */
export default function PreviewTable({ data }: PreviewTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: data.rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
    overscan: 20,
  });

  const formattedCount = useMemo(() => {
    return {
      rows: data.totalRows.toLocaleString(),
      cols: data.headers.length.toLocaleString(),
    };
  }, [data.totalRows, data.headers.length]);

  return (
    <section id="preview-table" className="glass rounded-2xl overflow-hidden animate-slide-up">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-6 py-4 border-b border-white/10">
        <h3 className="text-lg font-semibold">Data Preview</h3>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span id="preview-row-count" className="flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            {formattedCount.rows} rows
          </span>
          <span id="preview-col-count" className="flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="12" y1="3" x2="12" y2="21" />
            </svg>
            {formattedCount.cols} columns
          </span>
        </div>
      </div>

      {/* Table container */}
      <div className="overflow-x-auto">
        <div
          ref={parentRef}
          className="max-h-[500px] overflow-y-auto"
        >
          <table className="w-full border-collapse text-sm min-w-max">
            {/* Sticky header */}
            <thead className="sticky top-0 z-10">
              <tr className="bg-white/[0.06] backdrop-blur-sm border-b border-white/10">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap w-16">
                  #
                </th>
                {data.headers.map((header) => (
                  <th
                    key={header}
                    className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Virtualized body */}
            <tbody
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = data.rows[virtualRow.index];
                return (
                  <tr
                    key={virtualRow.index}
                    className={`
                      border-b border-white/5 transition-colors duration-150
                      ${virtualRow.index % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.02]'}
                      hover:bg-white/[0.05]
                    `}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <td className="px-4 py-2 text-muted-foreground/60 font-mono text-xs w-16">
                      {virtualRow.index + 1}
                    </td>
                    {data.headers.map((header) => (
                      <td
                        key={header}
                        className="px-4 py-2 whitespace-nowrap max-w-[200px] truncate"
                        title={row[header] || ''}
                      >
                        {row[header] || '—'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
