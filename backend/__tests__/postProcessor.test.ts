import { describe, it } from 'node:test';
import assert from 'node:assert';
import { postProcessRecords, validateCreatedAt, validateCRMStatus } from '../src/utils/postProcessor.js';
import { CRMRecord } from '../src/types/index.js';

describe('postProcessor', () => {
  it('validates and fixes edge cases in CRM records', () => {
    const rawRecords: CRMRecord[] = [
      {
        created_at: '2024-03-15T10:30:00.000Z',
        name: 'John Doe',
        email: 'john@example.com',
        mobile_without_country_code: '1234567890',
        country_code: '+1',
        crm_status: 'GOOD_LEAD_FOLLOW_UP',
        data_source: 'eden_park',
      },
      {
        created_at: 'invalid-date',
        name: 'Jane Smith',
        email: ' ',
        mobile_without_country_code: '',
        crm_status: 'INVALID_STATUS',
        data_source: 'UNKNOWN_SOURCE',
      },
      {
        created_at: '',
        name: 'Bob',
        email: 'bob@example.com',
        mobile_without_country_code: '',
        crm_note: 'This has\r\na newline\nand another\r',
        description: 'Line 1\nLine 2',
      }
    ] as CRMRecord[];

    const { valid, skipped } = postProcessRecords(rawRecords);

    // Assertions
    assert.strictEqual(valid.length, 2);
    assert.strictEqual(skipped.length, 1);

    // Record 1 (Valid)
    assert.strictEqual(valid[0].name, 'John Doe');
    assert.strictEqual(valid[0].crm_status, 'GOOD_LEAD_FOLLOW_UP');

    // Record 2 (Skipped)
    assert.strictEqual(skipped[0].reason, 'No email or mobile number found');
    assert.strictEqual(skipped[0].originalData.name, 'Jane Smith');

    // Record 3 (Newlines)
    assert.strictEqual(valid[1].name, 'Bob');
    assert.strictEqual(valid[1].crm_note, 'This has\\na newline\\nand another\\n');
    assert.strictEqual(valid[1].description, 'Line 1\\nLine 2');
    
    // Empty date
    assert.ok(!isNaN(new Date(valid[1].created_at).getTime()));
  });
});

