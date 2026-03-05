
import { FormSchema, FieldType } from './types';

export const DEFAULT_SCHEMAS: FormSchema[] = [
  {
    id: 'invoice-schema',
    name: 'Standard Invoice',
    fields: [
      { id: 'inv_num', name: 'Invoice Number', type: FieldType.TEXT, required: true },
      { id: 'inv_date', name: 'Date', type: FieldType.DATE, required: true },
      { id: 'vendor_name', name: 'Vendor Name', type: FieldType.TEXT, required: true },
      { id: 'items', name: 'Line Items', type: FieldType.TABLE, required: false, 
        columns: [
          { id: 'description', name: 'Description', type: FieldType.TEXT, required: true },
          { id: 'quantity', name: 'Qty', type: FieldType.NUMBER, required: true },
          { id: 'unit_price', name: 'Unit Price', type: FieldType.CURRENCY, required: true },
          { id: 'amount', name: 'Amount', type: FieldType.CURRENCY, required: true },
        ]
      },
      { id: 'total_amount', name: 'Total Amount', type: FieldType.CURRENCY, required: true },
    ],
  },
  {
    id: 'id-card-schema',
    name: 'Government ID',
    fields: [
      { id: 'id_fullname', name: 'Full Name', type: FieldType.TEXT, required: true },
      { id: 'id_number', name: 'ID Number', type: FieldType.TEXT, required: true },
      { id: 'id_dob', name: 'Date of Birth', type: FieldType.DATE, required: true },
      { id: 'id_expiry', name: 'Expiry Date', type: FieldType.DATE, required: false },
    ],
  },
];
