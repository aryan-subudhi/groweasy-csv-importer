import type { CRMRecord, CRMStatus, DataSource, SkippedRecord } from '../types/index.js';

// ============================================================================
// Allowed enum values
// ============================================================================

const VALID_CRM_STATUSES: ReadonlySet<string> = new Set<string>([
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
]);

const VALID_DATA_SOURCES: ReadonlySet<string> = new Set<string>([
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
]);

// ============================================================================
// Validators
// ============================================================================

/**
 * Validates crm_status against allowed enum values.
 * Returns the value if valid, otherwise returns empty string.
 */
export function validateCRMStatus(value: string): CRMStatus {
  const trimmed = value.trim();
  return VALID_CRM_STATUSES.has(trimmed) ? (trimmed as CRMStatus) : '';
}

/**
 * Validates data_source against allowed enum values.
 * Returns the value if valid, otherwise returns empty string.
 */
export function validateDataSource(value: string): DataSource {
  const trimmed = value.trim();
  return VALID_DATA_SOURCES.has(trimmed) ? (trimmed as DataSource) : '';
}

/**
 * Validates that a date string is parseable by `new Date()`.
 * Returns the ISO string if valid, otherwise the current ISO timestamp.
 */
export function validateCreatedAt(value: string): string {
  if (!value || value.trim().length === 0) {
    return new Date().toISOString();
  }

  const trimmed = value.trim();
  const date = new Date(trimmed);

  if (isNaN(date.getTime())) {
    return new Date().toISOString();
  }

  return date.toISOString();
}

/**
 * Escapes literal newline and carriage return characters in a string,
 * replacing them with their escaped representations.
 */
export function escapeNewlines(value: string): string {
  return value.replace(/\r\n/g, '\\n').replace(/\r/g, '\\n').replace(/\n/g, '\\n');
}

// ============================================================================
// Main Post-Processor
// ============================================================================

/**
 * Post-processes an array of CRM records from AI extraction:
 *
 * 1. Validates `crm_status` against allowed enum values (else sets to '')
 * 2. Validates `data_source` against allowed enum values (else sets to '')
 * 3. Validates `created_at` is parseable by `new Date()` (else sets to current ISO timestamp)
 * 4. Escapes newlines in all string fields
 * 5. Filters records: no email AND no mobile → moved to skipped[]
 *
 * @param records - Raw CRM records from AI extraction
 * @returns Object with `valid` (clean CRM records) and `skipped` (records missing contact info)
 */
export function postProcessRecords(records: CRMRecord[]): {
  valid: CRMRecord[];
  skipped: SkippedRecord[];
} {
  const valid: CRMRecord[] = [];
  const skipped: SkippedRecord[] = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];

    // Validate enum fields
    const processedRecord: CRMRecord = {
      created_at: validateCreatedAt(record.created_at),
      name: escapeNewlines(String(record.name ?? '')),
      email: escapeNewlines(String(record.email ?? '').trim()),
      country_code: escapeNewlines(String(record.country_code ?? '').trim()),
      mobile_without_country_code: escapeNewlines(
        String(record.mobile_without_country_code ?? '').trim(),
      ),
      company: escapeNewlines(String(record.company ?? '')),
      city: escapeNewlines(String(record.city ?? '')),
      state: escapeNewlines(String(record.state ?? '')),
      country: escapeNewlines(String(record.country ?? '')),
      lead_owner: escapeNewlines(String(record.lead_owner ?? '')),
      crm_status: validateCRMStatus(String(record.crm_status ?? '')),
      crm_note: escapeNewlines(String(record.crm_note ?? '')),
      data_source: validateDataSource(String(record.data_source ?? '')),
      possession_time: escapeNewlines(String(record.possession_time ?? '')),
      description: escapeNewlines(String(record.description ?? '')),
    };

    // Check if record has at least email OR mobile
    const hasEmail = processedRecord.email.length > 0;
    const hasMobile = processedRecord.mobile_without_country_code.length > 0;

    if (!hasEmail && !hasMobile) {
      skipped.push({
        rowIndex: i,
        originalData: recordToPlainObject(record),
        reason: 'No email or mobile number found',
      });
    } else {
      valid.push(processedRecord);
    }
  }

  return { valid, skipped };
}

/**
 * Converts a CRMRecord to a plain Record<string, string> for the skipped entry.
 */
function recordToPlainObject(record: CRMRecord): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    result[key] = String(value ?? '');
  }
  return result;
}
