'use client';

import { useCallback, useRef, useState } from 'react';
import { formatFileSize } from '@/utils/csvParser';

/** Props for DropZone */
interface DropZoneProps {
  /** Callback when a valid CSV file is selected */
  onFileSelected: (file: File) => void;
  /** Currently selected file, if any */
  selectedFile: File | null;
  /** Callback to remove the selected file */
  onRemove: () => void;
}

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * Drag-and-drop file upload zone for CSV files.
 * Features drag-over visual feedback, file validation (CSV only, max 50MB),
 * file info display after selection, and a sample CSV download link.
 */
export default function DropZone({ onFileSelected, selectedFile, onRemove }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndSelect = useCallback(
    (file: File) => {
      setError(null);

      if (!file.name.toLowerCase().endsWith('.csv')) {
        setError('Please upload a CSV file (.csv)');
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`File size exceeds 50MB limit (${formatFileSize(file.size)})`);
        return;
      }

      if (file.size === 0) {
        setError('File is empty');
        return;
      }

      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (file) validateAndSelect(file);
    },
    [validateAndSelect]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) validateAndSelect(file);
      // Reset input so the same file can be re-selected
      e.target.value = '';
    },
    [validateAndSelect]
  );

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // File selected state
  if (selectedFile) {
    return (
      <section
        id="dropzone"
        className="glass rounded-2xl p-8 animate-scale-in"
      >
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* File icon */}
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 shrink-0">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-indigo-400"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>

          {/* File info */}
          <div className="flex-1 text-center sm:text-left">
            <p className="font-semibold text-lg truncate max-w-xs" id="selected-file-name">
              {selectedFile.name}
            </p>
            <p className="text-sm text-muted-foreground mt-1" id="selected-file-size">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>

          {/* Remove button */}
          <button
            id="remove-file-btn"
            onClick={onRemove}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Remove
          </button>
        </div>
      </section>
    );
  }

  // Upload state
  return (
    <section id="dropzone" className="animate-fade-in">
      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleClick();
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative glass rounded-2xl p-12 sm:p-16 text-center cursor-pointer
          border-2 border-dashed transition-all duration-300
          ${isDragging
            ? 'border-indigo-500 bg-indigo-500/10 animate-pulse-glow'
            : 'border-white/20 hover:border-indigo-500/50 hover:bg-white/[0.02]'
          }
        `}
      >
        {/* Background glow on drag */}
        {isDragging && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500/5 to-violet-500/5 pointer-events-none" />
        )}

        {/* Upload cloud icon */}
        <div className={`mx-auto mb-6 transition-transform duration-300 ${isDragging ? 'scale-110 -translate-y-1' : ''}`}>
          <svg
            width="56"
            height="56"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`mx-auto transition-colors duration-300 ${isDragging ? 'text-indigo-400' : 'text-muted-foreground'}`}
          >
            <path d="M16 16l-4-4-4 4" />
            <path d="M12 12v9" />
            <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
            <path d="M16 16l-4-4-4 4" />
          </svg>
        </div>

        <h3 className="text-xl font-semibold mb-2">
          {isDragging ? 'Drop your file here' : 'Drag & drop your CSV file here'}
        </h3>
        <p className="text-muted-foreground mb-1">or click to browse</p>
        <p className="text-xs text-muted-foreground/60">CSV files only • Max 50MB</p>

        <input
          ref={fileInputRef}
          id="file-input"
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
          aria-label="Upload CSV file"
        />
      </div>

      {/* Error message */}
      {error && (
        <div id="dropzone-error" className="mt-4 flex items-center gap-2 text-sm text-rose-400 animate-slide-down">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          {error}
        </div>
      )}

      {/* Download sample CSV */}
      <div className="mt-6 text-center">
        <a
          id="download-sample-csv"
          href="/sample.csv"
          download="sample.csv"
          className="inline-flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download Sample CSV
        </a>
      </div>
    </section>
  );
}
