import type { ColumnMapping } from '../types/index.js';

// ============================================================================
// CRM field definitions — used in both prompt phases
// ============================================================================

const CRM_FIELDS = [
  'created_at',
  'name',
  'email',
  'country_code',
  'mobile_without_country_code',
  'company',
  'city',
  'state',
  'country',
  'lead_owner',
  'crm_status',
  'crm_note',
  'data_source',
  'possession_time',
  'description',
] as const;

const CRM_STATUS_VALUES = [
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
] as const;

const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
] as const;

// ============================================================================
// Phase 1 — Column Mapping Prompt
// ============================================================================

/**
 * Builds the system + user prompt pair for Phase 1: Column Mapping.
 *
 * The AI is asked to analyze CSV column headers and a small sample of data,
 * then map each source column to the most appropriate CRM field (or "unmapped").
 *
 * @param headers - Array of CSV column header strings
 * @param sampleRows - 3-5 sample rows of data for context
 * @returns An object with `system` and `user` prompt strings
 */
export function buildColumnMappingPrompt(
  headers: string[],
  sampleRows: Record<string, string>[],
): { system: string; user: string } {
  const system = `You are a CRM data mapping specialist. Your task is to analyze CSV column headers and sample data, then map each source column to the most appropriate CRM field.

## Available CRM Fields
${CRM_FIELDS.map((f) => `- \`${f}\``).join('\n')}

## Field Descriptions
- \`created_at\`: Date/time when the lead was created or recorded (look for: date, timestamp, created, registered, added)
- \`name\`: Full name of the lead/contact (look for: name, full name, contact name, first+last name combined)
- \`email\`: Primary email address (look for: email, e-mail, mail)
- \`country_code\`: Phone country code like +91, +1 (look for: country code, dial code, phone prefix)
- \`mobile_without_country_code\`: Phone number WITHOUT country code (look for: mobile, phone, cell, contact number, tel)
- \`company\`: Company or organization name (look for: company, organization, org, firm, business)
- \`city\`: City name (look for: city, town, municipality)
- \`state\`: State or province (look for: state, province, region)
- \`country\`: Country name (look for: country, nation)
- \`lead_owner\`: Person who owns/manages this lead (look for: owner, assigned to, agent, salesperson, rep)
- \`crm_status\`: Lead status — MUST be one of: ${CRM_STATUS_VALUES.join(', ')} (look for: status, stage, lead status, disposition)
- \`crm_note\`: Free-text notes, remarks, follow-up info (look for: notes, remarks, comments, follow-up, additional info)
- \`data_source\`: Source/campaign — MUST be one of: ${DATA_SOURCE_VALUES.join(', ')} (look for: source, campaign, channel, origin, project)
- \`possession_time\`: When the customer wants possession/delivery (look for: possession, timeline, delivery, move-in)
- \`description\`: General description of the lead or requirement (look for: description, details, requirement, about)

## Rules
1. Think step-by-step about each column: consider the header name AND the sample data.
2. If a column clearly matches a CRM field, map it.
3. If a column is ambiguous, use the sample data to make your best judgment.
4. If a column does NOT match any CRM field, set it to "unmapped".
5. Multiple source columns CAN map to the same CRM field if appropriate (e.g., first_name and last_name both → name).
6. When you see phone/mobile columns that include country code, map the full number to mobile_without_country_code — the extraction phase will handle splitting.
7. Columns with extra info (secondary phone, secondary email, remarks) should be mapped to "crm_note".

## Response Format
Return a JSON object with this exact structure:
{
  "mapping": {
    "Source Column Name 1": "crm_field_name",
    "Source Column Name 2": "crm_field_name",
    "Source Column Name 3": "unmapped"
  }
}`;

  const sampleTable = formatSampleTable(headers, sampleRows);

  const user = `Analyze the following CSV columns and sample data, then map each column to the appropriate CRM field.

## CSV Columns
${headers.map((h, i) => `${i + 1}. \`${h}\``).join('\n')}

## Sample Data (${sampleRows.length} rows)
${sampleTable}

Think through each column step-by-step, then return the JSON mapping.`;

  return { system, user };
}

// ============================================================================
// Phase 2 — Data Extraction Prompt
// ============================================================================

/**
 * Builds the system + user prompt pair for Phase 2: Data Extraction.
 *
 * The AI uses the confirmed column mapping to extract structured CRM records
 * from a batch of CSV rows, enforcing all data quality rules.
 *
 * @param mapping - The confirmed column mapping from Phase 1
 * @param batch - Batch of CSV rows to extract
 * @param batchIndex - Zero-based index of the current batch (for row numbering)
 * @param batchSize - Number of rows per batch (for accurate row indexing)
 * @returns An object with `system` and `user` prompt strings
 */
export function buildExtractionPrompt(
  mapping: ColumnMapping,
  batch: Record<string, string>[],
  batchIndex: number,
  batchSize: number,
): { system: string; user: string } {
  // Build readable mapping description
  const mappingDescription = Object.entries(mapping)
    .map(([src, target]) => `  "${src}" → ${target}`)
    .join('\n');

  const system = `You are a CRM data extraction engine. Your task is to convert raw CSV rows into clean, structured CRM records using the provided column mapping.

## Column Mapping (Source → CRM Field)
${mappingDescription}

## STRICT Data Quality Rules — You MUST follow ALL of these:

### Rule 1: crm_status Validation
crm_status MUST be exactly one of these values (case-sensitive):
- GOOD_LEAD_FOLLOW_UP
- DID_NOT_CONNECT
- BAD_LEAD
- SALE_DONE
If the source value doesn't match any of these exactly, try to infer the closest match:
- "follow up", "interested", "good lead", "hot lead" → GOOD_LEAD_FOLLOW_UP
- "not reachable", "no answer", "didn't connect", "unreachable", "no response" → DID_NOT_CONNECT
- "junk", "not interested", "bad", "invalid", "wrong number" → BAD_LEAD
- "sold", "converted", "closed", "done", "won" → SALE_DONE
If you still can't match, set to empty string "".

### Rule 2: data_source Validation
data_source MUST be exactly one of these values:
- leads_on_demand
- meridian_tower
- eden_park
- varah_swamy
- sarjapur_plots
Try fuzzy matching: "Meridian Tower" → "meridian_tower", "Eden Park Campaign" → "eden_park".
If no match is possible, set to empty string "".

### Rule 3: created_at Format
created_at must be parseable by JavaScript \`new Date()\`. Convert any date format to ISO 8601 string (e.g., "2024-03-15T10:30:00.000Z"). 
Common formats to handle: DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, "15 Mar 2024", "March 15, 2024", Unix timestamps.
If the date is ambiguous (e.g., 03/04/2024), prefer DD/MM/YYYY format.
If the date is unparseable or missing, set to empty string "".

### Rule 4: crm_note Aggregation
Put ALL of the following into crm_note (separated by " | "):
- Any remarks, follow-up notes, or comments
- Extra information from "unmapped" columns that contain useful text
- Additional phone numbers (beyond the primary)
- Additional email addresses (beyond the primary)
- Any other supplementary information

### Rule 5: Multiple Emails and Phones
- If multiple emails exist: first one → \`email\` field, rest → append to \`crm_note\`
- If multiple phone numbers exist: first one → \`mobile_without_country_code\` field, rest → append to \`crm_note\`
- Strip country code from mobile numbers (remove leading +91, 0091, +1, etc.) and put the code in \`country_code\`

### Rule 6: One Record Per Row
Each CSV row produces exactly ONE CRM record. Escape any literal newlines within field values as \\n.

### Rule 7: Skip Invalid Records
If a row has NEITHER a valid email NOR a valid mobile number, skip it. Include it in the "skipped" array with the reason "No email or mobile number found".

## Output CRM Record Fields (all are strings)
{
  "created_at": "",
  "name": "",
  "email": "",
  "country_code": "",
  "mobile_without_country_code": "",
  "company": "",
  "city": "",
  "state": "",
  "country": "",
  "lead_owner": "",
  "crm_status": "",
  "crm_note": "",
  "data_source": "",
  "possession_time": "",
  "description": ""
}

## Few-Shot Examples

### Example Input Row:
| Name | Email | Phone | Status | Source | Date | Remarks |
| John Doe | john@example.com, johnd@work.com | +91-9876543210 | Interested | Meridian Tower | 15/03/2024 | Call back after 5pm |

### Example Output Record:
{
  "created_at": "2024-03-15T00:00:00.000Z",
  "name": "John Doe",
  "email": "john@example.com",
  "country_code": "+91",
  "mobile_without_country_code": "9876543210",
  "company": "",
  "city": "",
  "state": "",
  "country": "",
  "lead_owner": "",
  "crm_status": "GOOD_LEAD_FOLLOW_UP",
  "crm_note": "Additional email: johnd@work.com | Call back after 5pm",
  "data_source": "meridian_tower",
  "possession_time": "",
  "description": ""
}

### Example Input Row (should be SKIPPED):
| Name | Email | Phone | Status | Source | Date | Remarks |
| Jane Smith | | | Junk | | 20/01/2024 | No contact info available |

### Example Skipped Entry:
{
  "rowIndex": 5,
  "reason": "No email or mobile number found"
}

### Example Input Row (messy data):
| Full Name | Mail ID | Contact No | Alternate No | Lead Status | Project | Registration Date | Notes |
| RAVI KUMAR | ravi.k@gmail.com | 00919845012345 | 8801234567 | not reachable | eden park phase 2 | 2024-Jan-10 | busy, try after 2pm. Also check varah_swamy interest |

### Example Output Record:
{
  "created_at": "2024-01-10T00:00:00.000Z",
  "name": "Ravi Kumar",
  "email": "ravi.k@gmail.com",
  "country_code": "+91",
  "mobile_without_country_code": "9845012345",
  "company": "",
  "city": "",
  "state": "",
  "country": "",
  "lead_owner": "",
  "crm_status": "DID_NOT_CONNECT",
  "crm_note": "Alternate phone: 8801234567 | busy, try after 2pm. Also check varah_swamy interest",
  "data_source": "eden_park",
  "possession_time": "",
  "description": ""
}

## Response Format
Return a JSON object with this exact structure:
{
  "records": [ { ...CRM record... }, ... ],
  "skipped": [ { "rowIndex": <number>, "reason": "<string>" }, ... ]
}`;

  // Format the batch rows as a table
  const allHeaders = Object.keys(batch[0] ?? {});
  const rowsFormatted = batch
    .map((row, idx) => {
      const globalRowIndex = batchIndex * batchSize + idx + 1; // 1-based row index (excluding header)
      const values = allHeaders.map((h) => row[h] ?? '');
      return `Row ${globalRowIndex}: | ${values.join(' | ')} |`;
    })
    .join('\n');

  const user = `Extract CRM records from the following ${batch.length} CSV rows.

## Column Headers
| ${allHeaders.join(' | ')} |

## Data Rows
${rowsFormatted}

Remember:
- Row indices in "skipped" should use the global row numbers shown above (Row N).
- Apply ALL 7 data quality rules strictly.
- Return valid JSON with "records" and "skipped" arrays.`;

  return { system, user };
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Formats sample rows as a readable markdown-style table for the prompt.
 */
function formatSampleTable(
  headers: string[],
  rows: Record<string, string>[],
): string {
  const headerRow = `| ${headers.join(' | ')} |`;
  const separator = `| ${headers.map(() => '---').join(' | ')} |`;
  const dataRows = rows
    .map((row) => {
      const values = headers.map((h) => {
        const val = row[h] ?? '';
        // Truncate very long values to keep prompt concise
        return val.length > 80 ? val.substring(0, 77) + '...' : val;
      });
      return `| ${values.join(' | ')} |`;
    })
    .join('\n');

  return `${headerRow}\n${separator}\n${dataRows}`;
}
