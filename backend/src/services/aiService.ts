import { GoogleGenAI, Type } from '@google/genai';
import { ColumnMapping, CRMRecord, SkippedRecord } from '../types/index.js';
import { buildColumnMappingPrompt, buildExtractionPrompt } from '../prompts/extractionPrompt.js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Analyzes CSV headers and samples to determine the column mapping
 */
export const analyzeColumns = async (headers: string[], sampleRows: Record<string, string>[]): Promise<ColumnMapping> => {
  const prompt = buildColumnMappingPrompt(headers, sampleRows);
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt.user,
    config: {
      systemInstruction: prompt.system,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          mapping: {
            type: Type.OBJECT,
            description: "Map of source column names to CRM field names. Use 'unmapped' if a column does not map to any CRM field.",
            additionalProperties: {
              type: Type.STRING
            }
          }
        },
        required: ["mapping"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error('AI returned empty response for column mapping');
  }

  const data = JSON.parse(text);
  return data.mapping;
};

/**
 * Extracts CRM records from a batch of CSV rows using the provided mapping
 */
export const extractRecords = async (mapping: ColumnMapping, batch: Record<string, string>[], batchIndex: number, batchSize: number): Promise<{ records: CRMRecord[], skipped: SkippedRecord[] }> => {
  const prompt = buildExtractionPrompt(mapping, batch, batchIndex, batchSize);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt.user,
    config: {
      systemInstruction: prompt.system,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          records: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                created_at: { type: Type.STRING },
                name: { type: Type.STRING },
                email: { type: Type.STRING },
                country_code: { type: Type.STRING },
                mobile_without_country_code: { type: Type.STRING },
                company: { type: Type.STRING },
                city: { type: Type.STRING },
                state: { type: Type.STRING },
                country: { type: Type.STRING },
                lead_owner: { type: Type.STRING },
                crm_status: { type: Type.STRING },
                crm_note: { type: Type.STRING },
                data_source: { type: Type.STRING },
                possession_time: { type: Type.STRING },
                description: { type: Type.STRING }
              }
            }
          },
          skipped: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rowIndex: { type: Type.INTEGER },
                reason: { type: Type.STRING }
              },
              required: ["rowIndex", "reason"]
            }
          }
        },
        required: ["records", "skipped"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error(`AI returned empty response for extraction on batch ${batchIndex}`);
  }

  const data = JSON.parse(text);
  return { records: data.records || [], skipped: data.skipped || [] };
};
