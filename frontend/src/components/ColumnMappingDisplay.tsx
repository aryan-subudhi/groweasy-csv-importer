'use client';

import type { ColumnMapping } from '@/types';

/** Props for ColumnMappingDisplay */
interface ColumnMappingDisplayProps {
  /** The AI-detected column mapping (source → CRM field) */
  mapping: ColumnMapping;
  /** Original CSV column headers */
  headers: string[];
}

/**
 * Displays the AI-detected column mapping from source CSV columns to CRM fields.
 * Two-column layout with arrow indicators.
 * Mapped fields shown in green, unmapped in muted gray.
 */
export default function ColumnMappingDisplay({ mapping, headers }: ColumnMappingDisplayProps) {
  const mappedCount = headers.filter(
    (h) => mapping[h] && mapping[h] !== 'unmapped'
  ).length;

  return (
    <section id="column-mapping" className="glass rounded-2xl p-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
              <polyline points="16 3 21 3 21 8" />
              <line x1="4" y1="20" x2="21" y2="3" />
              <polyline points="21 16 21 21 16 21" />
              <line x1="15" y1="15" x2="21" y2="21" />
              <line x1="4" y1="4" x2="9" y2="9" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold">AI Column Mapping</h3>
        </div>
        <span className="text-sm text-muted-foreground" id="mapped-count">
          {mappedCount} of {headers.length} columns mapped
        </span>
      </div>

      {/* Mapping grid */}
      <div className="space-y-2">
        {/* Column labels header */}
        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 px-4 pb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <span>Source Column</span>
          <span className="w-6" />
          <span>CRM Field</span>
        </div>

        {/* Mapping rows */}
        {headers.map((header) => {
          const target = mapping[header];
          const isMapped = target && target !== 'unmapped';

          return (
            <div
              key={header}
              id={`mapping-row-${header.replace(/\s+/g, '-').toLowerCase()}`}
              className={`
                grid grid-cols-[1fr_auto_1fr] gap-3 items-center px-4 py-3 rounded-xl
                transition-colors duration-200
                ${isMapped
                  ? 'bg-emerald-500/5 border border-emerald-500/15'
                  : 'bg-white/[0.02] border border-white/5'
                }
              `}
            >
              {/* Source */}
              <span className={`text-sm font-medium truncate ${isMapped ? 'text-emerald-300' : 'text-muted-foreground'}`}>
                {header}
              </span>

              {/* Arrow */}
              <div className={`flex items-center justify-center w-6 ${isMapped ? 'text-emerald-500' : 'text-white/20'}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>

              {/* Target */}
              <span className={`text-sm truncate ${isMapped ? 'text-emerald-400 font-medium' : 'text-muted-foreground/50 italic'}`}>
                {isMapped ? target : 'Not mapped'}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
