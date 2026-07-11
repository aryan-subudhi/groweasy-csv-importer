'use client';

import React, { useState, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { CRMRecord, SkippedRecord } from '@/types';
import Papa from 'papaparse';

interface ResultsTableProps {
  records: CRMRecord[];
  skipped: SkippedRecord[];
}

const CRM_COLUMNS = [
  'name', 'email', 'mobile_without_country_code', 'country_code', 
  'crm_status', 'data_source', 'company', 'city', 'state', 'country', 
  'created_at', 'lead_owner', 'crm_note', 'possession_time', 'description'
] as const;

export default function ResultsTable({ records, skipped }: ResultsTableProps) {
  const [activeTab, setActiveTab] = useState<'imported' | 'skipped'>('imported');
  const parentRef = useRef<HTMLDivElement>(null);

  const activeData = activeTab === 'imported' ? records : skipped;

  const virtualizer = useVirtualizer({
    count: activeData.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 5,
  });

  const handleDownload = () => {
    if (records.length === 0) return;
    
    const csv = Papa.unparse(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'groweasy_crm_import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    if (!status) return <span className="text-zinc-500">-</span>;
    
    let colorClass = 'bg-zinc-800 text-zinc-300 border-zinc-700';
    if (status === 'GOOD_LEAD_FOLLOW_UP') colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    else if (status === 'DID_NOT_CONNECT') colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    else if (status === 'BAD_LEAD') colorClass = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    else if (status === 'SALE_DONE') colorClass = 'bg-blue-500/10 text-blue-400 border-blue-500/20';

    return (
      <span className={`px-2.5 py-1 text-xs font-medium rounded-full border ${colorClass} whitespace-nowrap`}>
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col h-[600px]">
      {/* Tabs & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
        <div className="flex p-1 bg-white/5 border border-white/10 rounded-lg backdrop-blur-md">
          <button
            onClick={() => setActiveTab('imported')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'imported' 
                ? 'bg-indigo-500 text-white shadow-sm' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
            }`}
          >
            Imported Records ({records.length})
          </button>
          <button
            onClick={() => setActiveTab('skipped')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'skipped' 
                ? 'bg-amber-500 text-white shadow-sm' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
            }`}
          >
            Skipped ({skipped.length})
          </button>
        </div>

        {activeTab === 'imported' && records.length > 0 && (
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 text-white text-sm font-medium rounded-lg shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Download CSV
          </button>
        )}
      </div>

      {/* Table Container */}
      <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden shadow-xl flex flex-col">
        <div 
          ref={parentRef} 
          className="flex-1 overflow-auto custom-scrollbar"
        >
          {activeData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-zinc-500 italic">
              No records in this category.
            </div>
          ) : (
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-xs text-zinc-400 uppercase bg-zinc-900/80 sticky top-0 z-10 backdrop-blur-md">
                <tr>
                  <th className="px-4 py-3 font-medium whitespace-nowrap border-b border-white/10 bg-zinc-900/80 sticky left-0 z-20">#</th>
                  
                  {activeTab === 'imported' ? (
                    CRM_COLUMNS.map(col => (
                      <th key={col} className="px-4 py-3 font-medium whitespace-nowrap border-b border-white/10">
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))
                  ) : (
                    <>
                      <th className="px-4 py-3 font-medium whitespace-nowrap border-b border-white/10 text-amber-400">Skip Reason</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap border-b border-white/10">Original Data</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody 
                className="relative"
                style={{ height: `${virtualizer.getTotalSize()}px` }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  if (activeTab === 'imported') {
                    const record = records[virtualRow.index] as any;
                    return (
                      <tr 
                        key={virtualRow.index} 
                        className="absolute w-full border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                        style={{
                          top: 0,
                          left: 0,
                          transform: `translateY(${virtualRow.start}px)`,
                          height: `${virtualRow.size}px`
                        }}
                      >
                        <td className="px-4 py-3 text-zinc-500 bg-[#0a0a1a]/80 sticky left-0 z-10 backdrop-blur-sm border-r border-white/5">
                          {virtualRow.index + 1}
                        </td>
                        {CRM_COLUMNS.map(col => (
                          <td key={col} className="px-4 py-3 whitespace-nowrap text-zinc-300 max-w-xs truncate" title={record[col]}>
                            {col === 'crm_status' ? renderStatusBadge(record[col]) : (record[col] || <span className="text-zinc-600">-</span>)}
                          </td>
                        ))}
                      </tr>
                    );
                  } else {
                    const skip = skipped[virtualRow.index];
                    return (
                      <tr 
                        key={virtualRow.index} 
                        className="absolute w-full border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                        style={{
                          top: 0,
                          left: 0,
                          transform: `translateY(${virtualRow.start}px)`,
                          height: `${virtualRow.size}px`
                        }}
                      >
                        <td className="px-4 py-3 text-zinc-500 bg-[#0a0a1a]/80 sticky left-0 z-10 backdrop-blur-sm border-r border-white/5">
                          {skip.rowIndex}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-amber-400/90 font-medium max-w-xs truncate" title={skip.reason}>
                          {skip.reason}
                        </td>
                        <td className="px-4 py-3 text-zinc-400 font-mono text-xs truncate max-w-2xl" title={JSON.stringify(skip.originalData)}>
                          {JSON.stringify(skip.originalData)}
                        </td>
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
