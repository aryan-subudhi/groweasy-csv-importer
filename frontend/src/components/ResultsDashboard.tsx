'use client';

import React from 'react';

interface ResultsDashboardProps {
  totalImported: number;
  totalSkipped: number;
  totalRecords: number;
}

export default function ResultsDashboard({ totalImported, totalSkipped, totalRecords }: ResultsDashboardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 w-full max-w-5xl mx-auto">
      {/* Total Records Card */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-lg flex flex-col transition-transform hover:-translate-y-1">
        <div className="flex items-center gap-3 mb-2 text-zinc-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          <h3 className="font-medium">Total Processed</h3>
        </div>
        <div className="text-4xl font-bold text-zinc-100 mt-2">{totalRecords}</div>
        <p className="text-sm text-zinc-500 mt-2">Rows analyzed from CSV</p>
      </div>

      {/* Successfully Imported Card */}
      <div className="bg-white/5 backdrop-blur-xl border border-emerald-500/20 rounded-2xl p-6 shadow-lg shadow-emerald-500/5 flex flex-col transition-transform hover:-translate-y-1">
        <div className="flex items-center gap-3 mb-2 text-emerald-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <h3 className="font-medium">Successfully Extracted</h3>
        </div>
        <div className="text-4xl font-bold text-emerald-400 mt-2">{totalImported}</div>
        <p className="text-sm text-emerald-500/60 mt-2">Ready for CRM import</p>
      </div>

      {/* Skipped Card */}
      <div className="bg-white/5 backdrop-blur-xl border border-amber-500/20 rounded-2xl p-6 shadow-lg shadow-amber-500/5 flex flex-col transition-transform hover:-translate-y-1">
        <div className="flex items-center gap-3 mb-2 text-amber-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <h3 className="font-medium">Skipped/Invalid</h3>
        </div>
        <div className="text-4xl font-bold text-amber-400 mt-2">{totalSkipped}</div>
        <p className="text-sm text-amber-500/60 mt-2">Missing required contact info</p>
      </div>
    </div>
  );
}
