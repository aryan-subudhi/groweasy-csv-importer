// ===========================================
// GrowEasy CRM Record Types
// ===========================================

/** Allowed CRM status values */
export type CRMStatus =
  | ''
  | 'GOOD_LEAD_FOLLOW_UP'
  | 'DID_NOT_CONNECT'
  | 'BAD_LEAD'
  | 'SALE_DONE';

/** Allowed data source values */
export type DataSource =
  | ''
  | 'leads_on_demand'
  | 'meridian_tower'
  | 'eden_park'
  | 'varah_swamy'
  | 'sarjapur_plots';

/** A single CRM record with all 15 fields */
export interface CRMRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CRMStatus;
  crm_note: string;
  data_source: DataSource;
  possession_time: string;
  description: string;
}

/** A record that was skipped during AI extraction */
export interface SkippedRecord {
  rowIndex: number;
  originalData: Record<string, string>;
  reason: string;
}

/** Column mapping from source CSV headers to CRM fields */
export interface ColumnMapping {
  [sourceColumn: string]: string; // maps to CRM field name or "unmapped"
}

/** SSE event: batch progress */
export interface BatchProgressEvent {
  type: 'batch_progress';
  batchIndex: number;
  totalBatches: number;
  records: CRMRecord[];
  skipped: SkippedRecord[];
  progress: number; // 0-100
}

/** SSE event: column mapping result */
export interface ColumnMappingEvent {
  type: 'column_mapping';
  mapping: ColumnMapping;
  totalRows: number;
  totalBatches: number;
}

/** SSE event: processing complete */
export interface CompleteEvent {
  type: 'complete';
  totalImported: number;
  totalSkipped: number;
}

/** SSE event: error */
export interface ErrorEvent {
  type: 'error';
  message: string;
  batchIndex?: number;
}

/** Union of all SSE events */
export type SSEEvent =
  | ColumnMappingEvent
  | BatchProgressEvent
  | CompleteEvent
  | ErrorEvent;

/** Parsed CSV data from client-side parsing */
export interface CSVData {
  headers: string[];
  rows: Record<string, string>[];
  fileName: string;
  fileSize: number;
  totalRows: number;
}

/** Application step in the wizard */
export type WizardStep = 'upload' | 'preview' | 'processing' | 'results';
