import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

// ============================================================================
// CRM Record Zod Schema
// ============================================================================

/** Allowed CRM status values */
export const crmStatusSchema = z.enum([
  '',
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
]);

/** Allowed data source values */
export const dataSourceSchema = z.enum([
  '',
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
]);

/** Full CRM record validation schema */
export const crmRecordSchema = z.object({
  created_at: z.string(),
  name: z.string(),
  email: z.string(),
  country_code: z.string(),
  mobile_without_country_code: z.string(),
  company: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string(),
  lead_owner: z.string(),
  crm_status: crmStatusSchema,
  crm_note: z.string(),
  data_source: dataSourceSchema,
  possession_time: z.string(),
  description: z.string(),
});

/** Schema for an array of CRM records */
export const crmRecordArraySchema = z.array(crmRecordSchema);

/** Schema for a skipped record */
export const skippedRecordSchema = z.object({
  rowIndex: z.number(),
  originalData: z.record(z.string(), z.string()),
  reason: z.string(),
});

// ============================================================================
// File Upload Validation
// ============================================================================

/** Maximum allowed file size: 50MB */
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

/** Allowed MIME types for CSV files */
const ALLOWED_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'text/plain',
  'application/vnd.ms-excel',
  'text/comma-separated-values',
  'text/x-csv',
]);

/** Allowed file extensions */
const ALLOWED_EXTENSIONS = new Set(['.csv', '.CSV']);

/**
 * Validates that an uploaded file meets size and type requirements.
 *
 * @param file - The Multer file object to validate
 * @returns An object with `valid` boolean and optional `error` message
 */
export function validateUploadedFile(file: Express.Multer.File): {
  valid: boolean;
  error?: string;
} {
  if (!file) {
    return { valid: false, error: 'No file uploaded' };
  }

  // Check file size
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `File too large: ${sizeMB}MB. Maximum allowed size is 50MB.`,
    };
  }

  // Check file extension
  const originalName = file.originalname ?? '';
  const extension = originalName.substring(originalName.lastIndexOf('.'));
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return {
      valid: false,
      error: `Invalid file type: "${extension}". Only CSV files are accepted.`,
    };
  }

  // Check MIME type (lenient — some systems report different MIME types for CSV)
  if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
    // Only warn, don't reject — MIME detection is unreliable for CSV
    console.warn(
      `[Validation] Unexpected MIME type "${file.mimetype}" for file "${originalName}". Proceeding anyway since extension is .csv.`,
    );
  }

  return { valid: true };
}

/**
 * Express middleware that validates the uploaded file.
 * Returns 400 with error message if validation fails, otherwise calls next().
 */
export function validateFileMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const file = req.file;

  if (!file) {
    res.status(400).json({ success: false, error: 'No file uploaded. Please upload a CSV file.' });
    return;
  }

  const validation = validateUploadedFile(file);

  if (!validation.valid) {
    res.status(400).json({ success: false, error: validation.error });
    return;
  }

  next();
}
