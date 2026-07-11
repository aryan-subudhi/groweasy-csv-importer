import { parse } from 'csv-parse/sync';

/**
 * Result of parsing a CSV file.
 */
export interface ParsedCSV {
  headers: string[];
  rows: Record<string, string>[];
}

/**
 * Strips the UTF-8 BOM (Byte Order Mark) from the beginning of a buffer if present.
 * The BOM is a 3-byte sequence (0xEF, 0xBB, 0xBF) that some editors prepend to UTF-8 files.
 */
function stripBOM(buffer: Buffer): Buffer {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xef &&
    buffer[1] === 0xbb &&
    buffer[2] === 0xbf
  ) {
    return buffer.subarray(3);
  }
  return buffer;
}

/**
 * Detects the delimiter used in a CSV string by counting occurrences
 * of common delimiters in the first few lines.
 */
function detectDelimiter(sample: string): string {
  const candidates = [',', '\t', ';', '|'];
  const lines = sample.split('\n').slice(0, 5);

  let bestDelimiter = ',';
  let bestScore = 0;

  for (const delimiter of candidates) {
    // Score = consistency of delimiter count across lines
    const counts = lines
      .filter((line) => line.trim().length > 0)
      .map((line) => {
        // Simple count — doesn't handle quoted fields, but good enough for detection
        let count = 0;
        let inQuote = false;
        for (const char of line) {
          if (char === '"') {
            inQuote = !inQuote;
          } else if (char === delimiter && !inQuote) {
            count++;
          }
        }
        return count;
      });

    if (counts.length === 0) continue;

    const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;
    // Consistency: how close all lines are to the average count
    const variance =
      counts.reduce((sum, c) => sum + Math.pow(c - avgCount, 2), 0) /
      counts.length;

    // Prefer delimiters with higher count and lower variance
    const score = avgCount > 0 ? avgCount / (1 + variance) : 0;

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delimiter;
    }
  }

  return bestDelimiter;
}

/**
 * Parses a CSV file buffer into structured data with headers and row objects.
 *
 * Handles:
 * - UTF-8 BOM removal
 * - Automatic delimiter detection (comma, tab, semicolon, pipe)
 * - Quoted fields with embedded delimiters and newlines
 * - Whitespace trimming on headers and values
 *
 * @param buffer - The raw file buffer containing CSV data
 * @returns An object with `headers` (string[]) and `rows` (Record<string, string>[])
 * @throws Error if the CSV cannot be parsed or contains no data
 */
export function parseCSV(buffer: Buffer): ParsedCSV {
  const cleanBuffer = stripBOM(buffer);
  const content = cleanBuffer.toString('utf-8');

  if (content.trim().length === 0) {
    throw new Error('CSV file is empty');
  }

  const delimiter = detectDelimiter(content);

  const records: string[][] = parse(content, {
    delimiter,
    columns: false,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
    quote: '"',
    escape: '"',
    bom: true, // extra safety — csv-parse also handles BOM
  });

  if (records.length === 0) {
    throw new Error('CSV file contains no data');
  }

  // First row is always the header
  const rawHeaders = records[0];
  if (!rawHeaders || rawHeaders.length === 0) {
    throw new Error('CSV file has no headers');
  }

  // Deduplicate headers: append _2, _3, etc. for duplicates
  const headerCounts = new Map<string, number>();
  const headers = rawHeaders.map((h) => {
    const trimmed = h.trim();
    const existing = headerCounts.get(trimmed) ?? 0;
    headerCounts.set(trimmed, existing + 1);
    return existing > 0 ? `${trimmed}_${existing + 1}` : trimmed;
  });

  // Convert remaining rows into Record<string, string>
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < records.length; i++) {
    const row = records[i];
    const record: Record<string, string> = {};

    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = row[j]?.trim() ?? '';
    }

    // Skip entirely empty rows
    const hasData = Object.values(record).some((v) => v.length > 0);
    if (hasData) {
      rows.push(record);
    }
  }

  if (rows.length === 0) {
    throw new Error('CSV file contains headers but no data rows');
  }

  return { headers, rows };
}
