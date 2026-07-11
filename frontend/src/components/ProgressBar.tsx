'use client';

import React from 'react';

interface ProgressBarProps {
  progress: number;
  currentBatch: number;
  totalBatches: number;
  status: string;
}

export default function ProgressBar({ progress, currentBatch, totalBatches, status }: ProgressBarProps) {
  return (
    <div className="w-full max-w-2xl mx-auto my-8 p-6 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl">
      <div className="flex justify-between items-end mb-4">
        <div>
          <h3 className="text-lg font-semibold text-zinc-100">Processing Data</h3>
          <p className="text-sm text-zinc-400 mt-1">{status}</p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            {progress}%
          </span>
          <p className="text-xs text-zinc-500 mt-1">Batch {currentBatch} of {totalBatches}</p>
        </div>
      </div>
      
      {/* Progress Bar Container */}
      <div className="relative h-3 w-full bg-zinc-800/50 rounded-full overflow-hidden border border-white/5">
        {/* Animated Progress Fill */}
        <div 
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500 rounded-full transition-all duration-300 ease-out flex items-center justify-center overflow-hidden"
          style={{ 
            width: `${progress}%`,
            backgroundSize: '200% 100%',
            animation: 'shimmer 2s linear infinite'
          }}
        >
          {/* Shimmer effect inside the bar */}
          <div className="absolute inset-0 bg-white/20 w-full" style={{ animation: 'shimmer 1.5s infinite linear' }}></div>
        </div>
      </div>
      
      <div className="mt-4 flex justify-between text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
          </span>
          AI Extraction Active
        </span>
        <span>Please keep this tab open</span>
      </div>
    </div>
  );
}
