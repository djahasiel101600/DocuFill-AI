
import React, { useState, useEffect } from 'react';
import { DocumentEntry, FormSchema, ExtractedValue, FieldType, AuditLogEntry, FormField } from '../types';

interface DocumentReviewProps {
  document: DocumentEntry;
  schema: FormSchema;
  onSave: (updatedValues: ExtractedValue[], auditLogs: AuditLogEntry[]) => void;
  onClose: () => void;
}

const DocumentReview: React.FC<DocumentReviewProps> = ({ document, schema, onSave, onClose }) => {
  const [editableValues, setEditableValues] = useState<ExtractedValue[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    setEditableValues([...document.extractedData]);
  }, [document]);

  const handleValueChange = (fieldId: string, newValue: string) => {
    const oldValue = editableValues.find(v => v.fieldId === fieldId)?.value || '';
    if (oldValue === newValue) return;

    setEditableValues(prev => prev.map(v => 
      v.fieldId === fieldId ? { ...v, value: newValue } : v
    ));

    logEdit(fieldId, oldValue, newValue);
  };

  const handleTableValueChange = (fieldId: string, rowIndex: number, columnId: string, newValue: string) => {
    setEditableValues(prev => prev.map(v => {
      if (v.fieldId === fieldId && v.tableData) {
        const newTableData = [...v.tableData];
        const oldValue = newTableData[rowIndex][columnId];
        if (oldValue === newValue) return v;

        newTableData[rowIndex] = { ...newTableData[rowIndex], [columnId]: newValue };
        
        // Find column name for logging
        const field = schema.fields.find(f => f.id === fieldId);
        const colName = field?.columns?.find(c => c.id === columnId)?.name || columnId;
        logEdit(`${field?.name} (Row ${rowIndex + 1}, ${colName})`, oldValue, newValue);
        
        return { ...v, tableData: newTableData };
      }
      return v;
    }));
  };

  const addTableRow = (fieldId: string) => {
    setEditableValues(prev => prev.map(v => {
      if (v.fieldId === fieldId) {
        const field = schema.fields.find(f => f.id === fieldId);
        const newRow: Record<string, string> = {};
        field?.columns?.forEach(col => { newRow[col.id] = ''; });
        return { ...v, tableData: [...(v.tableData || []), newRow] };
      }
      return v;
    }));
  };

  const removeTableRow = (fieldId: string, rowIndex: number) => {
    setEditableValues(prev => prev.map(v => {
      if (v.fieldId === fieldId && v.tableData) {
        const newTableData = v.tableData.filter((_, i) => i !== rowIndex);
        return { ...v, tableData: newTableData };
      }
      return v;
    }));
  };

  const logEdit = (fieldName: string, oldValue: string, newValue: string) => {
    const newLog: AuditLogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      documentId: document.id,
      timestamp: Date.now(),
      fieldName,
      oldValue,
      newValue,
      user: 'Clerk Processor'
    };
    setLogs(prev => [...prev, newLog]);
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-100 text-green-700 border-green-200';
    if (score >= 0.4) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-red-100 text-red-700 border-red-200';
  };

  const getConfidenceIcon = (score: number) => {
    if (score >= 0.8) return 'fa-check-circle';
    if (score >= 0.4) return 'fa-circle-exclamation';
    return 'fa-triangle-exclamation';
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/60 backdrop-blur-sm p-4 md:p-8 overflow-hidden">
      <div className="bg-white w-full max-w-7xl mx-auto h-full rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
              <i className="fas fa-chevron-left text-lg"></i>
            </button>
            <h2 className="text-xl font-bold text-slate-800">Review: {document.title}</h2>
          </div>
          <div className="flex items-center space-x-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button 
              onClick={() => onSave(editableValues, logs)}
              className="px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 shadow-md transition-all active:scale-95"
            >
              Complete Validation
            </button>
          </div>
        </div>

        {/* Content Split View */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-50">
          {/* Image Pane */}
          <div className="lg:w-1/2 h-full bg-slate-200 flex flex-col relative overflow-hidden border-r border-slate-200">
            <div className="absolute top-4 left-4 z-10">
              <span className="bg-slate-800/80 backdrop-blur text-white px-3 py-1 rounded text-xs font-semibold">
                Original Document
              </span>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-start justify-center">
              <img 
                src={document.imageUrl} 
                alt="Document Source" 
                className="max-w-full h-auto shadow-xl rounded border border-slate-300"
              />
            </div>
          </div>

          {/* Form Pane */}
          <div className="lg:w-1/2 h-full flex flex-col bg-white">
            <div className="px-8 py-6 flex-1 overflow-auto scrollbar-thin">
              <div className="max-w-3xl mx-auto space-y-10">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">Data Verification</h3>
                  <p className="text-sm text-slate-500">Edit or confirm values extracted by AI.</p>
                </div>

                <div className="space-y-8">
                  {schema.fields.map((field) => {
                    const extracted = editableValues.find(v => v.fieldId === field.id);
                    const confidence = extracted?.confidence || 0;

                    if (field.type === FieldType.TABLE) {
                      return (
                        <div key={field.id} className="space-y-4">
                          <label className="block text-sm font-bold text-slate-700 flex items-center justify-between">
                            <span>{field.name}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border flex items-center space-x-1 ${getConfidenceColor(confidence)}`}>
                              <i className={`fas ${getConfidenceIcon(confidence)}`}></i>
                              <span>{Math.round(confidence * 100)}% Confidence</span>
                            </span>
                          </label>
                          
                          <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                                <tr>
                                  {field.columns?.map(col => (
                                    <th key={col.id} className="px-3 py-3 border-b border-slate-200">{col.name}</th>
                                  ))}
                                  <th className="px-3 py-3 border-b border-slate-200 w-10"></th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {extracted?.tableData?.map((row, rowIndex) => (
                                  <tr key={rowIndex} className="group">
                                    {field.columns?.map(col => (
                                      <td key={col.id} className="px-2 py-2">
                                        <input 
                                          type="text"
                                          value={row[col.id] || ''}
                                          onChange={(e) => handleTableValueChange(field.id, rowIndex, col.id, e.target.value)}
                                          className="w-full px-2 py-1.5 border border-transparent hover:border-slate-200 focus:border-indigo-500 focus:bg-white bg-slate-50/50 rounded outline-none transition-all"
                                        />
                                      </td>
                                    ))}
                                    <td className="px-2 py-2 text-right">
                                      <button 
                                        onClick={() => removeTableRow(field.id, rowIndex)}
                                        className="text-slate-300 hover:text-red-500 p-1"
                                      >
                                        <i className="fas fa-trash-alt"></i>
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                                {(!extracted?.tableData || extracted.tableData.length === 0) && (
                                  <tr>
                                    <td colSpan={(field.columns?.length || 0) + 1} className="px-3 py-6 text-center text-slate-400 italic">
                                      No rows detected.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                            <button 
                              onClick={() => addTableRow(field.id)}
                              className="w-full py-3 bg-slate-50 text-indigo-600 text-xs font-bold hover:bg-indigo-50 transition-colors border-t border-slate-200"
                            >
                              <i className="fas fa-plus mr-2"></i> Add Row
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // Standard Fields
                    return (
                      <div key={field.id} className="group">
                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center justify-between">
                          <span>
                            {field.name}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border flex items-center space-x-1 ${getConfidenceColor(confidence)}`}>
                            <i className={`fas ${getConfidenceIcon(confidence)}`}></i>
                            <span>{Math.round(confidence * 100)}% Confidence</span>
                          </span>
                        </label>
                        
                        <div className="relative">
                          <input 
                            type={field.type === FieldType.DATE ? 'date' : 'text'}
                            value={extracted?.value || ''}
                            onChange={(e) => handleValueChange(field.id, e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-slate-800 font-medium"
                            placeholder={`Enter ${field.name.toLowerCase()}...`}
                          />
                          {field.type === FieldType.CURRENCY && (
                             <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                               <i className="fas fa-dollar-sign"></i>
                             </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {logs.length > 0 && (
                  <div className="mt-12 pt-8 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Pending Edits</h4>
                    <div className="space-y-3">
                      {logs.slice(-3).map((log) => (
                        <div key={log.id} className="text-[11px] flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-100">
                          <span className="text-slate-600">Updated <span className="font-bold">{log.fieldName}</span></span>
                          <span className="text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentReview;
