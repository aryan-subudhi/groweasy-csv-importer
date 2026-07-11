'use client';

import React, { useEffect, useState } from 'react';

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export default function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  const [isVisible, setIsVisible] = useState(false);

  // Trigger animation on mount
  useEffect(() => {
    setIsVisible(true);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(onDismiss, 300); // Wait for exit animation
  };

  return (
    <div 
      className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4 transition-all duration-300 ease-out
        ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-8 opacity-0'}
      `}
    >
      <div className="bg-rose-500/10 backdrop-blur-xl border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl shadow-lg shadow-rose-900/20 flex items-start gap-3">
        <svg className="w-5 h-5 text-rose-400 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-rose-300 mb-0.5">Error</h3>
          <p className="text-sm opacity-90">{message}</p>
        </div>
        
        <button 
          onClick={handleDismiss}
          className="p-1 hover:bg-rose-500/20 rounded-lg transition-colors text-rose-400 shrink-0"
          aria-label="Dismiss error"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
