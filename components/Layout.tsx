
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: 'fa-table-columns' },
    { id: 'schemas', name: 'Forms', icon: 'fa-file-signature' },
    { id: 'audit', name: 'Audit Logs', icon: 'fa-clock-rotate-left' },
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden md:flex">
        <div className="p-6 flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <i className="fas fa-file-invoice text-xl"></i>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">DocuFill AI</span>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <i className={`fas ${tab.icon} w-5`}></i>
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
        
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center space-x-3 px-4 py-3 bg-slate-50 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-slate-600">
              <i className="fas fa-user text-xs"></i>
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-700 truncate">Clerk Processor</p>
              <p className="text-[10px] text-slate-500 truncate">Admin Office</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-3 z-40">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center space-y-1 ${
              activeTab === tab.id ? 'text-indigo-600' : 'text-slate-500'
            }`}
          >
            <i className={`fas ${tab.icon} text-lg`}></i>
            <span className="text-[10px] font-medium">{tab.name}</span>
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-10">
          <h1 className="text-lg font-semibold text-slate-800 capitalize">{activeTab}</h1>
          <div className="flex items-center space-x-4">
             <div className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-bold">
               System Ready
             </div>
          </div>
        </header>
        
        <div className="flex-1 overflow-auto p-4 md:p-8 pb-20 md:pb-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
