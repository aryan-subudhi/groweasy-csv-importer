'use client';

import React, { useState } from 'react';
import Head from 'next/head';
import ThemeToggle from '@/components/ThemeToggle';
import StepIndicator from '@/components/StepIndicator';
import DropZone from '@/components/DropZone';
import PreviewTable from '@/components/PreviewTable';
import ColumnMappingDisplay from '@/components/ColumnMappingDisplay';
import ProgressBar from '@/components/ProgressBar';
import ResultsDashboard from '@/components/ResultsDashboard';
import ResultsTable from '@/components/ResultsTable';
import ErrorBanner from '@/components/ErrorBanner';
import { WizardStep, CSVData, ColumnMapping, CRMRecord, SkippedRecord, SSEEvent } from '@/types';

export default function Home() {
  const [currentStep, setCurrentStep] = useState<WizardStep>('upload');
  const [completedSteps, setCompletedSteps] = useState<WizardStep[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<CSVData | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping | null>(null);
  const [records, setRecords] = useState<CRMRecord[]>([]);
  const [skipped, setSkipped] = useState<SkippedRecord[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0, percent: 0, status: 'Initializing...' });
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Total expected records tracking
  const [totalRecordsToProcess, setTotalRecordsToProcess] = useState(0);

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    try {
      // Import Papa dynamically here if needed or it's handled inside DropZone via csvParser
      // But DropZone doesn't do it, so let's use our utility
      const { parseCSVFile } = await import('@/utils/csvParser');
      const parsedData = await parseCSVFile(file);
      setCsvData(parsedData);
      setTotalRecordsToProcess(parsedData.totalRows);
      
      setCurrentStep('preview');
      setCompletedSteps(['upload']);
    } catch (err: any) {
      setError(err.message || 'Failed to parse CSV file');
      setSelectedFile(null);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    
    setCurrentStep('processing');
    setCompletedSteps(['upload', 'preview']);
    setIsProcessing(true);
    setRecords([]);
    setSkipped([]);
    setColumnMapping(null);
    setProgress({ current: 0, total: 0, percent: 0, status: 'Connecting to AI service...' });
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      
      const response = await fetch(`${apiUrl}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }
      
      if (!response.body) {
        throw new Error('ReadableStream not supported');
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Keep the last partial line in the buffer
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const eventData = line.slice(6);
              if (!eventData.trim()) continue;
              
              const event = JSON.parse(eventData) as SSEEvent;
              
              if (event.type === 'column_mapping') {
                setColumnMapping(event.mapping);
                setProgress(prev => ({ 
                  ...prev, 
                  total: event.totalBatches, 
                  status: 'Column mapping complete. Extracting records...' 
                }));
              } 
              else if (event.type === 'batch_progress') {
                setRecords(prev => [...prev, ...event.records]);
                setSkipped(prev => [...prev, ...event.skipped]);
                setProgress({
                  current: event.batchIndex,
                  total: event.totalBatches,
                  percent: event.progress,
                  status: `Processing batch ${event.batchIndex} of ${event.totalBatches}`
                });
              }
              else if (event.type === 'complete') {
                setCurrentStep('results');
                setCompletedSteps(['upload', 'preview', 'processing']);
                setIsProcessing(false);
                setProgress(prev => ({ ...prev, percent: 100, status: 'Complete' }));
              }
              else if (event.type === 'error') {
                throw new Error(event.message);
              }
            } catch (parseError) {
              console.error('Error parsing SSE data:', parseError, 'Raw line:', line);
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Import error:', err);
      setError(err.message || 'An error occurred during import');
      setIsProcessing(false);
      // Fallback: if we were processing, let's just stay on processing page but show error
    }
  };

  const handleStartOver = () => {
    setCurrentStep('upload');
    setCompletedSteps([]);
    setSelectedFile(null);
    setCsvData(null);
    setColumnMapping(null);
    setRecords([]);
    setSkipped([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-zinc-100 selection:bg-indigo-500/30">
      <Head>
        <title>GrowEasy | AI-Powered CSV Importer</title>
      </Head>
      
      <ThemeToggle />
      
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}
      
      <main className="max-w-7xl mx-auto px-4 py-8 sm:py-12 flex flex-col items-center">
        {/* Header */}
        <div className="text-center mb-10 w-full max-w-3xl">
          <div className="inline-flex items-center justify-center p-3 bg-white/5 border border-white/10 rounded-2xl mb-4 backdrop-blur-xl shadow-xl">
            <svg className="w-8 h-8 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
            GrowEasy <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">AI Importer</span>
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto text-sm sm:text-base">
            Upload any CSV format. Our AI will automatically map the columns, extract contact information, and format it perfectly for your CRM.
          </p>
        </div>
        
        {/* Stepper */}
        <div className="w-full max-w-4xl mb-12">
          <StepIndicator currentStep={currentStep} completedSteps={completedSteps} />
        </div>
        
        {/* Step Content Area */}
        <div className="w-full flex-1 flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* STEP 1: UPLOAD */}
          {currentStep === 'upload' && (
            <DropZone 
              selectedFile={selectedFile}
              onFileSelected={handleFileSelected}
              onRemove={() => setSelectedFile(null)}
            />
          )}
          
          {/* STEP 2: PREVIEW */}
          {currentStep === 'preview' && csvData && (
            <div className="w-full flex flex-col gap-6">
              <div className="flex justify-between items-center bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 sm:p-6 shadow-xl">
                <div>
                  <h2 className="text-xl font-semibold text-zinc-100">Preview Data</h2>
                  <p className="text-sm text-zinc-400 mt-1">
                    Found {csvData.totalRows} rows and {csvData.headers.length} columns in {csvData.fileName}.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={handleStartOver}
                    className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleConfirmImport}
                    className="flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 rounded-lg shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
                  >
                    Confirm Import
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </button>
                </div>
              </div>
              
              <div className="w-full relative h-[500px]">
                <PreviewTable data={csvData} />
              </div>
            </div>
          )}
          
          {/* STEP 3: PROCESSING */}
          {currentStep === 'processing' && (
            <div className="w-full max-w-4xl flex flex-col gap-6 items-center">
              <ProgressBar 
                progress={progress.percent} 
                currentBatch={progress.current} 
                totalBatches={progress.total}
                status={progress.status}
              />
              
              {columnMapping && csvData && (
                <div className="w-full animate-in fade-in slide-in-from-top-4 duration-500">
                  <ColumnMappingDisplay mapping={columnMapping} headers={csvData.headers} />
                </div>
              )}
            </div>
          )}
          
          {/* STEP 4: RESULTS */}
          {currentStep === 'results' && (
            <div className="w-full flex flex-col gap-8">
              <ResultsDashboard 
                totalRecords={totalRecordsToProcess}
                totalImported={records.length}
                totalSkipped={skipped.length}
              />
              
              <ResultsTable records={records} skipped={skipped} />
              
              <div className="flex justify-center mt-4">
                <button 
                  onClick={handleStartOver}
                  className="px-6 py-3 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl transition-colors shadow-lg flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  Import Another File
                </button>
              </div>
            </div>
          )}
          
        </div>
      </main>
    </div>
  );
}
