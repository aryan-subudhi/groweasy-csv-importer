import Papa from 'papaparse';
import type { CSVData } from '@/types';

/**
 * Parse a CSV file on the client side using PapaParse.
 * Handles UTF-8 BOM, encoding detection, and skips empty lines.
 *
 * @param file - The CSV File object to parse
 * @returns Parsed CSV data with headers, rows, file metadata
 */
export function parseCSVFile(file: File): Promise<CSVData> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      encoding: 'UTF-8',
      transformHeader: (header: string) => header.trim(),
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        const rows = results.data as Record<string, string>[];

        if (headers.length === 0) {
          reject(new Error('No columns found in CSV file. Please check the file format.'));
          return;
        }

        if (rows.length === 0) {
          reject(new Error('CSV file contains no data rows.'));
          return;
        }

        resolve({
          headers,
          rows,
          fileName: file.name,
          fileSize: file.size,
          totalRows: rows.length,
        });
      },
      error: (error: Error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`));
      },
    });
  });
}

/**
 * Format file size from bytes to a human-readable string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
