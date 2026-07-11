import { Request, Response } from 'express';
import { parseCSV } from '../services/csvService.js';
import { analyzeColumns, extractRecords } from '../services/aiService.js';
import { splitIntoBatches, processWithRetry } from '../services/batchProcessor.js';
import { postProcessRecords } from '../utils/postProcessor.js';
import { CRMRecord, SkippedRecord, SSEEvent } from '../types/index.js';

const BATCH_SIZE = 25;

/**
 * Handles the CSV upload and processes it via SSE streaming.
 */
export const handleUpload = async (req: Request, res: Response): Promise<void> => {
  // We use SSE, so set the required headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable Nginx buffering
  res.setHeader('Access-Control-Allow-Origin', '*'); // Since frontend is on :3000

  // Helper to send SSE events safely
  const sendEvent = (event: SSEEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    if (!req.file) {
      sendEvent({ type: 'error', message: 'No file uploaded' });
      res.end();
      return;
    }

    // 1. Parse CSV
    const { headers, rows } = parseCSV(req.file.buffer);
    
    if (rows.length === 0) {
      sendEvent({ type: 'error', message: 'CSV file is empty or invalid' });
      res.end();
      return;
    }

    // 2. Phase 1: Analyze columns (use first 5 rows as sample)
    const sampleRows = rows.slice(0, 5);
    const mapping = await processWithRetry(() => analyzeColumns(headers, sampleRows), 3);
    
    const batches = splitIntoBatches(rows, BATCH_SIZE);

    // Send column mapping event to frontend
    sendEvent({
      type: 'column_mapping',
      mapping,
      totalRows: rows.length,
      totalBatches: batches.length
    });

    let totalImported = 0;
    let totalSkipped = 0;

    // 3. Phase 2: Extract data batch by batch
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      
      try {
        // Extract with AI (with retries)
        const { records, skipped } = await processWithRetry(
          () => extractRecords(mapping, batch, i, BATCH_SIZE), 
          3
        );

        // Post-process the extracted records
        const processed = postProcessRecords(records);
        
        // Combine skipped records (from AI and from post-processing)
        const allSkipped = [...skipped, ...processed.skipped];
        
        totalImported += processed.valid.length;
        totalSkipped += allSkipped.length;

        // Send progress event
        sendEvent({
          type: 'batch_progress',
          batchIndex: i + 1,
          totalBatches: batches.length,
          records: processed.valid,
          skipped: allSkipped,
          progress: Math.round(((i + 1) / batches.length) * 100)
        });
      } catch (batchError) {
        console.error(`Error processing batch ${i}:`, batchError);
        sendEvent({
          type: 'error',
          message: `Failed to process batch ${i + 1}`,
          batchIndex: i + 1
        });
        // We continue processing other batches even if one fails
      }
    }

    // 4. Send complete event
    sendEvent({
      type: 'complete',
      totalImported,
      totalSkipped
    });
    
  } catch (error: any) {
    console.error('Fatal error during upload processing:', error);
    sendEvent({ 
      type: 'error', 
      message: error.message || 'An unexpected error occurred during processing' 
    });
  } finally {
    res.end();
  }
};
