import React, { useState, useEffect } from 'react';
import { getHistory, deleteSession, clearHistory } from '../../services/storageService';
import { SavedSession } from '../../types';
import { Clock, Trash2, MessageSquare, ChevronRight, Search, Activity, Heart, ShieldCheck, Leaf, Brain } from 'lucide-react';
import { useAppContext } from '../../App';

const History = () => {
  const { user } = useAppContext();
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<SavedSession | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (user) {
        loadHistory();
    }
  }, [user]);

  const loadHistory = () => {
    if (user) {
        setSessions(getHistory(user.email));
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (user) {
        const updated = deleteSession(id, user.email);
        setSessions(updated);
        if (selectedSession?.id === id) setSelectedSession(null);
    }
  };

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to delete all history?")) {
      if (user) {
        clearHistory(user.email);
        setSessions([]);
        setSelectedSession(null);
      }
    }
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'STRESS': return <Waves className="text-blue-400" size={18} />;
      case 'MEDICAL': return <Activity className="text-emerald-400" size={18} />;
      case 'YOGA': return <Leaf className="text-yellow-400" size={18} />;
      case 'REFORM': return <ShieldCheck className="text-orange-400" size={18} />;
      case 'STUDY': return <Brain className="text-purple-400" size={18} />;
      default: return <Heart className="text-pink-400" size={18} />;
    }
  };
  
  // Need to import Waves locally since it's used in getIcon
  const Waves = ({className, size}: {className?: string, size?: number}) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
    </svg>
  );

  const filteredSessions = sessions.filter(s => {
    const matchesFilter = filter === 'ALL' || s.type === filter;
    const matchesSearch = s.preview.toLowerCase().includes(search.toLowerCase()) || 
                          s.personaName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="h-full flex flex-col md:flex-row gap-6 animate-[fadeIn_0.5s_ease-out]">
      {/* Sidebar List */}
      <div className={`w-full md:w-1/3 glass-panel p-4 rounded-3xl flex flex-col h-full ${selectedSession ? 'hidden md:flex' : 'flex'}`}>
         <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold font-rajdhani flex items-center gap-2">
               <Clock className="text-orange-400" /> History
            </h2>
            {sessions.length > 0 && (
              <button onClick={handleClearAll} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 px-2 py-1 rounded bg-red-500/10 hover:bg-red-500/20 transition">
                <Trash2 size={12} /> Clear All
              </button>
            )}
         </div>

         {/* Search & Filter */}
         <div className="space-y-3 mb-4">
            <div className="relative">
               <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
               <input 
                 type="text" 
                 placeholder="Search conversations..." 
                 value={search}
                 onChange={(e) => setSearch(e.target.value)}
                 className="w-full bg-black/20 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50"
               />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
               {['ALL', 'STRESS', 'MEDICAL', 'YOGA', 'REFORM', 'STUDY'].map(f => (
                 <button 
                   key={f}
                   onClick={() => setFilter(f)}
                   className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all ${filter === f ? 'bg-orange-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                 >
                   {f}
                 </button>
               ))}
            </div>
         </div>

         {/* List */}
         <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {filteredSessions.length === 0 ? (
               <div className="text-center text-gray-500 mt-10">
                  <MessageSquare size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No conversations found.</p>
               </div>
            ) : (
               filteredSessions.map(session => (
                 <div 
                   key={session.id}
                   onClick={() => setSelectedSession(session)}
                   className={`p-4 rounded-xl cursor-pointer transition-all border ${selectedSession?.id === session.id ? 'bg-white/10 border-orange-500/50 shadow-lg' : 'bg-white/5 border-transparent hover:bg-white/10 hover:border-white/10'}`}
                 >
                    <div className="flex justify-between items-start mb-2">
                       <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-full bg-black/30 border border-white/10">
                             {getIcon(session.type)}
                          </div>
                          <div>
                             <h4 className="font-bold text-sm text-white">{session.personaName}</h4>
                             <span className="text-[10px] text-gray-400">{new Date(session.date).toLocaleDateString()}</span>
                          </div>
                       </div>
                       <button onClick={(e) => handleDelete(e, session.id)} className="text-gray-600 hover:text-red-400 p-1">
                          <Trash2 size={14} />
                       </button>
                    </div>
                    <p className="text-xs text-gray-300 line-clamp-2">{session.preview}</p>
                 </div>
               ))
            )}
         </div>
      </div>

      {/* Detail View */}
      <div className={`w-full md:w-2/3 glass-panel-heavy rounded-3xl overflow-hidden flex flex-col h-full ${!selectedSession ? 'hidden md:flex' : 'flex'}`}>
         {!selectedSession ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
               <MessageSquare size={64} className="mb-4" />
               <p>Select a conversation to view transcript</p>
            </div>
         ) : (
            <>
               <div className="p-6 border-b border-white/10 bg-black/20 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <button onClick={() => setSelectedSession(null)} className="md:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10">
                        Back
                     </button>
                     <div>
                        <h2 className="text-xl font-bold font-rajdhani text-white">{selectedSession.personaName}</h2>
                        <p className="text-xs text-gray-400">{new Date(selectedSession.date).toLocaleString()}</p>
                     </div>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-orange-400">
                     {selectedSession.messages.length} Messages
                  </div>
               </div>

               <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-black/10">
                  {selectedSession.messages.map((msg, i) => (
                     <div key={i} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-orange-500/10 border border-orange-500/30 text-right' : 'bg-white/5 border border-white/10'}`}>
                           <p className="text-sm leading-relaxed text-white/90 whitespace-pre-wrap">{msg.text}</p>
                        </div>
                     </div>
                  ))}
               </div>
            </>
         )}
      </div>
    </div>
  );
};

export default History;