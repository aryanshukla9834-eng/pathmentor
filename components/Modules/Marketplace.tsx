import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../../App';
import { StudyMaterial, ADMIN_EMAILS } from '../../types';
import { FileText, Book, Upload, Lock, Mic, Send, Volume2, Bot, Download, ExternalLink } from 'lucide-react';
import { askStudyAssistant, generateSpeech, createAudioBufferFromPCM } from '../../services/geminiService';
import { getMarketplaceItems, saveMarketplaceItem } from '../../services/storageService';
import BottomControlBar from '../Shared/BottomControlBar';

const Marketplace = () => {
  const { user, voiceGender } = useAppContext();
  const isAdmin = user && ADMIN_EMAILS.includes(user.email);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [uploadForm, setUploadForm] = useState({ title: '', type: 'PDF', url: '' });
  const [query, setQuery] = useState('');
  const [assistantResponse, setAssistantResponse] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Load persisted items
    setMaterials(getMarketplaceItems());
  }, []);

  useEffect(() => {
    if (query.length > 0 && isSpeaking) {
        stopAudio();
    }
  }, [query]);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  const stopAudio = () => {
      if (sourceRef.current) {
          try { sourceRef.current.stop(); } catch(e) {}
          sourceRef.current = null;
      }
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const newMat: StudyMaterial = {
        id: Date.now().toString(),
        title: uploadForm.title,
        type: uploadForm.type as any,
        url: uploadForm.url,
        author: user?.name || 'Admin'
    };
    
    // Save to storage
    const updated = saveMarketplaceItem(newMat);
    setMaterials(updated);
    
    setUploadForm({ title: '', type: 'PDF', url: '' });
    alert("Material Uploaded Successfully!");
  };

  const handleAskAI = async () => {
      if (!query) return;
      setLoading(true);
      setAssistantResponse("PathMentor AI is searching...");
      stopAudio();
      try {
          const res = await askStudyAssistant(`User asks about study materials: ${query}`, voiceGender);
          const responseText = res.text || "I couldn't find anything.";
          setAssistantResponse(responseText);
          playAudio(responseText);
      } finally {
          setLoading(false);
          setQuery('');
      }
  };

  const fallbackTTS = (text: string) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes(voiceGender === 'Female' ? 'Female' : 'Male'));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
  }

  const playAudio = async (text: string) => {
      stopAudio();
      try {
          const base64 = await generateSpeech(text, voiceGender);
          if (base64) {
              if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
                  audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
              }
              if (audioCtxRef.current.state === 'suspended') {
                  await audioCtxRef.current.resume();
              }
              const buffer = createAudioBufferFromPCM(audioCtxRef.current, base64);
              const source = audioCtxRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioCtxRef.current.destination);
              source.start(0);
              sourceRef.current = source;
              setIsSpeaking(true);
              source.onended = () => {
                  setIsSpeaking(false);
                  sourceRef.current = null;
              };
          } else {
              fallbackTTS(text);
          }
      } catch (e) { 
          console.error(e); 
          fallbackTTS(text);
      }
  };

  const handleDownload = (url: string) => {
      if (!url) return;
      // In a real app, this would trigger a download. 
      // Here we simulate it by opening the link.
      window.open(url, '_blank');
  };

  return (
    <div className="space-y-6 relative h-full flex flex-col text-gray-800">
        <header className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-3xl font-bold font-rajdhani text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-green-600">Study Marketplace</h2>
              <p className="text-gray-500 text-sm">Access premium notes and resources.</p>
            </div>
            {isAdmin && <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">ADMIN MODE</span>}
        </header>

        {isAdmin && (
            <div className="glass-panel-light p-6 rounded-2xl border border-orange-200 bg-white/50">
                <h3 className="font-bold mb-4 flex items-center gap-2 text-gray-700"><Upload size={18} className="text-orange-500"/> Upload Content</h3>
                <form onSubmit={handleUpload} className="flex flex-col md:flex-row gap-4">
                    <input 
                        placeholder="Title (e.g. Physics Chapter 1)" 
                        value={uploadForm.title}
                        onChange={e => setUploadForm({...uploadForm, title: e.target.value})}
                        className="flex-1 glass-input-light p-3 rounded-lg" 
                        required
                    />
                    <input 
                        placeholder="URL (e.g. Google Drive Link)" 
                        value={uploadForm.url}
                        onChange={e => setUploadForm({...uploadForm, url: e.target.value})}
                        className="flex-1 glass-input-light p-3 rounded-lg" 
                        required
                    />
                    <select 
                        value={uploadForm.type}
                        onChange={e => setUploadForm({...uploadForm, type: e.target.value})}
                        className="glass-input-light p-3 rounded-lg text-gray-700"
                    >
                        <option value="PDF">PDF</option>
                        <option value="Book">Book</option>
                        <option value="Note">Note</option>
                    </select>
                    <button type="submit" className="bg-green-600 text-white hover:bg-green-700 px-8 py-3 rounded-lg font-bold shadow-lg">Publish</button>
                </form>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 flex-1 overflow-y-auto pb-20 p-2 custom-scrollbar">
            {materials.length === 0 ? (
                <div className="col-span-3 text-center py-20 opacity-50 flex flex-col items-center">
                    <Book size={48} className="mb-4 text-gray-400" />
                    <p>No study materials available yet.</p>
                    {isAdmin && <p className="text-sm text-orange-500 mt-2">Use the form above to upload content.</p>}
                </div>
            ) : materials.map((mat) => (
                <div key={mat.id} className="glass-panel-light p-6 rounded-2xl hover:shadow-xl transition-all h-fit border border-gray-100 bg-white/70 group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-orange-100 to-transparent rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
                    
                    <div className="flex items-start justify-between mb-4 relative z-10">
                        <div className={`p-3 rounded-xl ${mat.type === 'Book' ? 'bg-blue-100 text-blue-500' : 'bg-red-100 text-red-500'}`}>
                            {mat.type === 'Book' ? <Book /> : <FileText />}
                        </div>
                        <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded border border-gray-200">{mat.type}</span>
                    </div>
                    
                    <h4 className="font-bold text-lg text-gray-800 mb-1 group-hover:text-orange-500 transition-colors relative z-10 line-clamp-1" title={mat.title}>{mat.title}</h4>
                    <p className="text-sm text-gray-400 mb-6 relative z-10">Uploaded by {mat.author}</p>
                    
                    <button 
                        onClick={() => handleDownload(mat.url)}
                        className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-orange-500 transition-colors shadow-lg relative z-10"
                    >
                        {mat.url.startsWith('http') ? <ExternalLink size={16} /> : <Download size={16} />} 
                        {mat.url.startsWith('http') ? 'Open Resource' : 'Download'}
                    </button>
                </div>
            ))}
        </div>

        {assistantResponse && (
             <div className="fixed bottom-24 md:bottom-28 right-4 left-4 md:left-72 z-30 p-4 bg-white shadow-2xl border border-orange-100 rounded-xl flex items-start gap-4 animate-[slideUp_0.3s]">
                 <div className="p-2 bg-orange-100 rounded-full">
                    <Bot className="text-orange-500 shrink-0" />
                 </div>
                 <div className="flex-1">
                    <p className="text-sm text-gray-700">{assistantResponse}</p>
                 </div>
                 <button onClick={() => setAssistantResponse('')} className="text-xs text-gray-400 hover:text-gray-600">Dismiss</button>
             </div>
        )}

        <BottomControlBar 
            value={query}
            onChange={setQuery}
            onSend={handleAskAI}
            onSpeakerClick={() => {}}
            isSpeaking={isSpeaking}
            isLoading={loading}
            placeholder="Search materials or ask PathMentor..."
        />
    </div>
  );
};

export default Marketplace;