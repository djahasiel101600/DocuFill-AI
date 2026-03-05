
import { GoogleGenAI, Type } from "@google/genai";
import { FormSchema, ExtractedValue, FieldType } from "../types";

export const extractDocumentData = async (
  imageData: string,
  schema: FormSchema
): Promise<ExtractedValue[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const base64Data = imageData.split(',')[1] || imageData;

  // Build a strict schema for Gemini to follow
  const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        fieldId: { type: Type.STRING, description: 'The ID of the field being extracted' },
        value: { type: Type.STRING, description: 'The extracted text for this field. For tables, provide a summary string.' },
        confidence: { type: Type.NUMBER, description: 'A score from 0.0 to 1.0 indicating extraction confidence' },
        originalValue: { type: Type.STRING, description: 'The raw text as it appeared in the document' },
        tableData: { 
          type: Type.ARRAY, 
          items: { 
            type: Type.OBJECT,
            description: 'Row data for a table field. Keys should match column IDs.'
          },
          description: 'Used only if the field is a TABLE type.'
        }
      },
      required: ['fieldId', 'value', 'confidence', 'originalValue'],
    },
  };

  const fieldList = schema.fields.map(f => {
    let desc = `- ${f.name} (ID: ${f.id}, Type: ${f.type})`;
    if (f.type === FieldType.TABLE && f.columns) {
      desc += `. This is a table with columns: ${f.columns.map(c => `${c.name} (ID: ${c.id})`).join(', ')}.`;
    }
    return desc;
  }).join('\n');

  const prompt = `
    Analyze this document and extract the following information based on these fields:
    ${fieldList}
    
    CRITICAL INSTRUCTIONS:
    1. For fields with type 'table', identify the tabular region and extract all rows. 
    2. In 'tableData', provide an array of objects where each key is a column ID.
    3. Normalize dates to YYYY-MM-DD.
    4. Normalize currency and numbers to plain numeric values.
    5. Assign a confidence score (0.0 to 1.0) based on legibility.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'image/jpeg' } },
            { text: prompt }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      }
    });

    const result = JSON.parse(response.text || '[]');
    return result as ExtractedValue[];
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw error;
  }
};
