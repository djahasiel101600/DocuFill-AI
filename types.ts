
export enum FieldType {
  TEXT = 'text',
  NUMBER = 'number',
  DATE = 'date',
  CURRENCY = 'currency',
  TABLE = 'table',
}

export interface FormField {
  id: string;
  name: string;
  type: FieldType;
  required: boolean;
  columns?: FormField[]; // Only used if type is TABLE
}

export interface FormSchema {
  id: string;
  name: string;
  fields: FormField[];
}

export interface ExtractedValue {
  fieldId: string;
  value: string; // Used for simple types or summary of table
  confidence: number; // 0 to 1
  originalValue: string;
  tableData?: Record<string, string>[]; // Array of rows for TABLE type
}

export interface DocumentEntry {
  id: string;
  title: string;
  timestamp: number;
  imageUrl: string;
  schemaId: string;
  extractedData: ExtractedValue[];
  status: 'pending' | 'reviewed' | 'error';
}

export interface AuditLogEntry {
  id: string;
  documentId: string;
  timestamp: number;
  fieldName: string;
  oldValue: string;
  newValue: string;
  user: string;
}
