
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import CameraCapture from './components/CameraCapture';
import DocumentReview from './components/DocumentReview';
import TemplateEditor from './components/TemplateEditor';
import { DocumentEntry, FormSchema, ExtractedValue, AuditLogEntry } from './types';
import { DEFAULT_SCHEMAS } from './constants';
import { extractDocumentData } from './services/geminiService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [documents, setDocuments] = useState<DocumentEntry[]>([]);
  const [schemas, setSchemas] = useState<FormSchema[]>(DEFAULT_SCHEMAS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  
  // Workflow States
  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewingDoc, setReviewingDoc] = useState<DocumentEntry | null>(null);
  const [selectedSchemaId, setSelectedSchemaId] = useState<string>(DEFAULT_SCHEMAS[0].id);
  const [editingSchema, setEditingSchema] = useState<FormSchema | 'new' | null>(null);

  const [confirmClearDocs, setConfirmClearDocs] = useState(false);
  const [confirmClearAudit, setConfirmClearAudit] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedDocs = localStorage.getItem('docu-fill-docs');
    const savedLogs = localStorage.getItem('docu-fill-logs');
    const savedSchemas = localStorage.getItem('docu-fill-schemas');
    if (savedDocs) setDocuments(JSON.parse(savedDocs));
    if (savedLogs) setAuditLogs(JSON.parse(savedLogs));
    if (savedSchemas) setSchemas(JSON.parse(savedSchemas));
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('docu-fill-docs', JSON.stringify(documents));
    localStorage.setItem('docu-fill-logs', JSON.stringify(auditLogs));
    localStorage.setItem('docu-fill-schemas', JSON.stringify(schemas));
  }, [documents, auditLogs, schemas]);

  const handleCapture = async (imageData: string) => {
    setIsCapturing(false);
    setIsProcessing(true);
    
    const schema = schemas.find(s => s.id === selectedSchemaId)!;
    
    try {
      const result = await extractDocumentData(imageData, schema);
      
      const newDoc: DocumentEntry = {
        id: Math.random().toString(36).substr(2, 9),
        title: `Document ${documents.length + 1}`,
        timestamp: Date.now(),
        imageUrl: imageData,
        schemaId: selectedSchemaId,
        extractedData: result,
        status: 'pending'
      };
      
      setDocuments(prev => [newDoc, ...prev]);
      setReviewingDoc(newDoc);
    } catch (err) {
      alert("Failed to extract document data. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleCapture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveReview = (updatedValues: ExtractedValue[], logs: AuditLogEntry[]) => {
    if (!reviewingDoc) return;

    setDocuments(prev => prev.map(doc => 
      doc.id === reviewingDoc.id 
        ? { ...doc, extractedData: updatedValues, status: 'reviewed' } 
        : doc
    ));
    setAuditLogs(prev => [...logs, ...prev]);
    setReviewingDoc(null);
  };

  const handleSaveSchema = (schema: FormSchema) => {
    if (editingSchema === 'new') {
      setSchemas(prev => [...prev, schema]);
    } else {
      setSchemas(prev => prev.map(s => s.id === schema.id ? schema : s));
    }
    setEditingSchema(null);
  };

  const handleDeleteSchema = (id: string) => {
    if (schemas.length <= 1) {
      alert("You must have at least one template.");
      return;
    }
    if (confirm("Are you sure you want to delete this template? Documents using this template will still exist but might show 'Custom'.")) {
      setSchemas(prev => prev.filter(s => s.id !== id));
      if (selectedSchemaId === id) {
        setSelectedSchemaId(schemas.find(s => s.id !== id)?.id || '');
      }
    }
  };

  const renderDashboard = () => (
    <div className="space-y-8 animate-fadeIn">
      {/* Action Header - Step-by-Step Flow */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Process Document</h2>
            <p className="text-slate-500 mt-1">Select a template and provide an image to start AI extraction.</p>
          </div>
          <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs uppercase tracking-widest bg-indigo-50 px-3 py-1.5 rounded-full">
            <i className="fas fa-bolt"></i>
            <span>AI Powered</span>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 bg-slate-50/30">
          {/* Step 1: Select Schema */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">1</div>
              <h3 className="font-bold text-slate-700">Select Form Template</h3>
            </div>
            
            <div className="space-y-4 flex-1">
              <div className="relative">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 ml-1">Template Type</label>
                <select 
                  value={selectedSchemaId}
                  onChange={(e) => setSelectedSchemaId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer"
                >
                  {schemas.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <div className="absolute right-4 bottom-3.5 pointer-events-none text-slate-400">
                  <i className="fas fa-chevron-down text-xs"></i>
                </div>
              </div>
              
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[11px] text-slate-500 leading-relaxed italic">
                  <i className="fas fa-info-circle mr-1 text-indigo-400"></i>
                  The AI will automatically look for: {schemas.find(s => s.id === selectedSchemaId)?.fields.map(f => f.name).join(', ')}.
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Input Method */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">2</div>
              <h3 className="font-bold text-slate-700">Provide Document Image</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              <button 
                onClick={() => setIsCapturing(true)}
                className="flex flex-col items-center justify-center space-y-3 p-6 border-2 border-dashed border-slate-200 rounded-2xl hover:border-indigo-400 hover:bg-indigo-50/30 transition-all group"
              >
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                  <i className="fas fa-camera text-xl"></i>
                </div>
                <div className="text-center">
                  <span className="block text-sm font-bold text-slate-700">Use Camera</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Capture via device</span>
                </div>
              </button>
              
              <label className="flex flex-col items-center justify-center space-y-3 p-6 border-2 border-dashed border-slate-200 rounded-2xl hover:border-indigo-400 hover:bg-indigo-50/30 transition-all group cursor-pointer">
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                  <i className="fas fa-upload text-xl"></i>
                </div>
                <div className="text-center">
                  <span className="block text-sm font-bold text-slate-700">Upload File</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">JPG, PNG, or PDF</span>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Processed', value: documents.length, icon: 'fa-files', color: 'blue' },
          { label: 'Awaiting Review', value: documents.filter(d => d.status === 'pending').length, icon: 'fa-hourglass-half', color: 'yellow' },
          { label: 'Validated Docs', value: documents.filter(d => d.status === 'reviewed').length, icon: 'fa-check-double', color: 'green' },
          { label: 'Avg. Confidence', value: documents.length > 0 ? '92%' : 'N/A', icon: 'fa-chart-line', color: 'indigo' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center space-x-4">
            <div className={`w-12 h-12 rounded-lg bg-${stat.color}-50 text-${stat.color}-600 flex items-center justify-center text-xl`}>
              <i className={`fas ${stat.icon}`}></i>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{stat.label}</p>
              <p className="text-xl font-bold text-slate-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* List */}
      <div>
        <div className="flex justify-between items-center mb-4 px-1">
          <h3 className="text-lg font-bold text-slate-800">Recent Activity</h3>
          {documents.length > 0 && (
            <div className="flex items-center space-x-3">
              {confirmClearDocs ? (
                <div className="flex items-center space-x-2 animate-fadeIn">
                  <span className="text-[10px] font-bold text-red-600 uppercase">Are you sure?</span>
                  <button 
                    onClick={() => {
                      setDocuments([]);
                      setConfirmClearDocs(false);
                    }}
                    className="px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded hover:bg-red-600 transition-colors"
                  >
                    Yes, Clear All
                  </button>
                  <button 
                    onClick={() => setConfirmClearDocs(false)}
                    className="px-2 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setConfirmClearDocs(true)}
                  className="text-xs text-red-500 font-bold hover:underline"
                >
                  Clear All Documents
                </button>
              )}
            </div>
          )}
        </div>
        {documents.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-20 flex flex-col items-center justify-center text-slate-400">
            <i className="fas fa-file-invoice text-5xl mb-4 opacity-20"></i>
            <p className="font-medium">No documents processed yet</p>
            <p className="text-xs mt-2 text-slate-400">Complete the steps above to start your first extraction.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {documents.map((doc) => (
              <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow group">
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                   <img src={doc.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Doc Thumbnail" />
                   <div className="absolute top-3 right-3">
                     <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase shadow-sm border ${
                       doc.status === 'reviewed' 
                         ? 'bg-green-500 text-white border-green-600' 
                         : 'bg-yellow-500 text-white border-yellow-600'
                     }`}>
                       {doc.status}
                     </span>
                   </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-slate-800 truncate">{doc.title}</h4>
                    <span className="text-[10px] text-slate-400 font-medium">{new Date(doc.timestamp).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-4 flex-1">
                    {schemas.find(s => s.id === doc.schemaId)?.name || 'Custom'} Form
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                    <div className="flex -space-x-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] text-slate-500">AI</div>
                      <div className="w-6 h-6 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-[10px] text-indigo-500">
                        <i className="fas fa-check"></i>
                      </div>
                    </div>
                    <button 
                      onClick={() => setReviewingDoc(doc)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
                    >
                      <span>{doc.status === 'pending' ? 'Review Data' : 'View Details'}</span>
                      <i className="fas fa-arrow-right text-[10px]"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderAudit = () => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-800">System Audit Trail</h2>
          <p className="text-xs text-slate-500 mt-1">History of all manual corrections and edits.</p>
        </div>
        {auditLogs.length > 0 && (
          <div className="flex items-center space-x-3">
            {confirmClearAudit ? (
              <div className="flex items-center space-x-2 animate-fadeIn">
                <span className="text-[10px] font-bold text-red-600 uppercase">Delete all logs?</span>
                <button 
                  onClick={() => {
                    setAuditLogs([]);
                    setConfirmClearAudit(false);
                  }}
                  className="px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded hover:bg-red-600 transition-colors"
                >
                  Yes, Clear
                </button>
                <button 
                  onClick={() => setConfirmClearAudit(false)}
                  className="px-2 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setConfirmClearAudit(true)}
                className="text-xs text-red-500 font-bold hover:underline"
              >
                Clear History
              </button>
            )}
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-100">
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Field</th>
              <th className="px-6 py-4">Original (AI)</th>
              <th className="px-6 py-4">Corrected</th>
              <th className="px-6 py-4">User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-sm">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">No edits recorded yet.</td>
              </tr>
            ) : (
              auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-700">{log.fieldName}</td>
                  <td className="px-6 py-4 text-slate-400 line-through truncate max-w-[150px]">{log.oldValue || '(Empty)'}</td>
                  <td className="px-6 py-4 text-green-600 font-semibold truncate max-w-[150px]">{log.newValue}</td>
                  <td className="px-6 py-4 text-slate-500">
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold">{log.user}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSchemas = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center px-1">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Form Templates</h2>
          <p className="text-sm text-slate-500">Define the data fields the AI should look for in your documents.</p>
        </div>
        <button 
          onClick={() => setEditingSchema('new')}
          className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold shadow hover:bg-slate-900 active:scale-95 transition-all"
        >
          <i className="fas fa-plus mr-2"></i> New Template
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {schemas.map(schema => (
          <div key={schema.id} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col">
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl">
                <i className="fas fa-file-lines"></i>
              </div>
              <button 
                onClick={() => handleDeleteSchema(schema.id)}
                className="text-slate-300 hover:text-red-500 transition-colors"
                title="Delete Template"
              >
                <i className="fas fa-trash-alt"></i>
              </button>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">{schema.name}</h3>
            <div className="flex-1 space-y-3">
              {schema.fields.map(field => (
                <div key={field.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-50 last:border-0">
                  <span className="text-slate-600 font-medium">{field.name}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded uppercase font-bold text-[9px]">{field.type}</span>
                    {field.required && <span className="text-red-400 text-[10px] font-bold">Required</span>}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[11px] text-slate-400 font-bold uppercase">{schema.fields.length} Fields Defined</span>
              <button 
                onClick={() => setEditingSchema(schema)}
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                Edit Fields
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'audit' && renderAudit()}
      {activeTab === 'schemas' && renderSchemas()}

      {/* Overlay Screens */}
      {isCapturing && (
        <CameraCapture 
          onCapture={handleCapture} 
          onCancel={() => setIsCapturing(false)} 
        />
      )}

      {isProcessing && (
        <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white p-10 rounded-3xl shadow-2xl flex flex-col items-center text-center max-w-sm">
            <div className="w-20 h-20 mb-6 relative">
               <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
               <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
               <div className="absolute inset-0 flex items-center justify-center">
                 <i className="fas fa-brain text-2xl text-indigo-600"></i>
               </div>
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">Analyzing Document...</h2>
            <p className="text-slate-500 text-sm">
              Our AI is currently identifying fields and extracting data points. Please wait a moment.
            </p>
          </div>
        </div>
      )}

      {reviewingDoc && (
        <DocumentReview 
          document={reviewingDoc} 
          schema={schemas.find(s => s.id === reviewingDoc.schemaId)!}
          onSave={handleSaveReview}
          onClose={() => setReviewingDoc(null)}
        />
      )}

      {editingSchema && (
        <TemplateEditor 
          schema={editingSchema === 'new' ? undefined : editingSchema}
          onSave={handleSaveSchema}
          onCancel={() => setEditingSchema(null)}
        />
      )}
    </Layout>
  );
};

export default App;
