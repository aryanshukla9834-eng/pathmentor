

import React, { useState, useRef, useEffect } from 'react';
import { askStudyAssistant, generateStudyImage, editImage, generateSpeech, createAudioBufferFromPCM, transcribeAudio, StudyMode } from '../../services/geminiService';
import { Loader2, Send, Camera, ImagePlus, Wand2, Brain, Mic, Volume2, Scan, Globe, Zap, FileAudio, Settings2 } from 'lucide-react';
import { useAppContext } from '../../App';
import BottomControlBar from '../Shared/BottomControlBar';

const SmartStudy = () => {
  const { updateXP, voiceGender, addNotification } = useAppContext();
  const [input, setInput] = useState('');
  const [response, setResponse] = useState<{text: string, grounding: any[]} | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Modes & Configs
  const [toolMode, setToolMode] = useState<'chat' | 'image-gen' | 'image-edit' | 'transcribe'>('chat');
  const [chatMode, setChatMode] = useState<StudyMode>('standard');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Image Configs
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [imageSize, setImageSize] = useState("1K");

  const [isPlaying, setIsPlaying] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (input.length > 0 && isPlaying) stopAudio();
  }, [input]);

  useEffect(() => {
      return () => stopAudio();
  }, []);

  const stopAudio = () => {
    if (sourceRef.current) {
        try { sourceRef.current.stop(); } catch(e) {}
        sourceRef.current = null;
    }
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  const handleSend = async () => {
    if (!input && toolMode !== 'transcribe') return; // Transcribe might trigger without text input first
    setLoading(true);
    setResponse(null);
    stopAudio();

    try {
        if (toolMode === 'chat') {
            const res = await askStudyAssistant(input, voiceGender, selectedImage || undefined, chatMode);
            const responseText = res.text || "I couldn't find an answer.";
            setResponse({ text: responseText, grounding: res.grounding || [] });
            updateXP(50);
            addNotification("Study Helper", "Explanation ready. +50 XP", "success"); 
            playResponse(responseText);
        } else if (toolMode === 'image-gen') {
            const imgUrl = await generateStudyImage(input, aspectRatio, imageSize);
            if (imgUrl) {
                const text = `Generated ${imageSize} image with ${aspectRatio} ratio based on your prompt.`;
                setResponse({ text: text, grounding: [{ web: { uri: imgUrl, title: 'Generated Image' } }] });
                addNotification("Art Generated", "Image creation successful!", "success");
                playResponse(text);
            } else {
                setResponse({ text: "Image generation failed. Try a simpler prompt.", grounding: [] });
                addNotification("Generation Failed", "Could not generate image.", "error");
            }
        } else if (toolMode === 'image-edit' && selectedImage) {
             const imgUrl = await editImage(selectedImage.split(',')[1], input);
             if (imgUrl) {
                 const text = "I have edited the image as requested.";
                 setResponse({ text: text, grounding: [{ web: { uri: imgUrl, title: 'Edited Image' } }] });
                 addNotification("Edit Complete", "Image modified successfully.", "success");
                 playResponse(text);
             } else {
                 setResponse({ text: "Image editing failed.", grounding: [] });
                 addNotification("Edit Failed", "Could not modify image.", "error");
             }
        }
    } catch (error: any) {
        console.error(error);
        if (error.message?.includes("403")) {
            setResponse({ text: "Access Denied (403). Your API Key cannot access this model.", grounding: [] });
        } else {
            setResponse({ text: "An error occurred. Please try again.", grounding: [] });
        }
    } finally {
        setLoading(false);
    }
  };

  const startRecording = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          audioChunksRef.current = [];

          recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
          recorder.onstop = async () => {
              const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
              // Convert blob to base64
              const reader = new FileReader();
              reader.readAsDataURL(audioBlob);
              reader.onloadend = async () => {
                  const base64 = reader.result as string;
                  setLoading(true);
                  const text = await transcribeAudio(base64);
                  setLoading(false);
                  if (text) {
                      setInput(text);
                      setToolMode('chat'); // Switch to chat to send it
                      addNotification("Voice Transcribed", "Audio converted to text.", "info");
                  } else {
                      alert("Transcription failed.");
                  }
              };
          };
          recorder.start();
          setIsRecording(true);
      } catch (e) {
          alert("Mic permission denied.");
      }
  };

  const stopRecording = () => {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
  };

  const playResponse = async (text: string) => {
      stopAudio();
      try {
          const audioBase64 = await generateSpeech(text.substring(0, 500), voiceGender); 
          if (audioBase64) {
              if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
                  audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
              }
              if (audioCtxRef.current.state === 'suspended') await audioCtxRef.current.resume();
              
              const buffer = createAudioBufferFromPCM(audioCtxRef.current, audioBase64);
              const source = audioCtxRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioCtxRef.current.destination);
              source.start(0);
              sourceRef.current = source;
              setIsPlaying(true);
              source.onended = () => { setIsPlaying(false); sourceRef.current = null; };
          } else {
              // Browser fallback
              const u = new SpeechSynthesisUtterance(text);
              window.speechSynthesis.speak(u);
          }
      } catch (e) { console.error(e); }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
              setSelectedImage(e.target?.result as string);
              setScanning(true);
              setTimeout(() => setScanning(false), 2000); 
              addNotification("Image Added", "Ready for analysis.", "info");
          };
          reader.readAsDataURL(file);
      }
  };

  return (
    <div className="h-full flex flex-col relative max-w-4xl mx-auto space-y-4 text-gray-800">
       
       {/* Top Mode Selectors */}
       <div className="glass-panel-light p-2 rounded-2xl flex flex-wrap gap-2 justify-center shadow-sm">
           {[
             { id: 'chat', label: 'Ask AI', icon: Brain },
             { id: 'image-gen', label: 'Generate Art', icon: ImagePlus },
             { id: 'image-edit', label: 'Edit Photo', icon: Wand2 },
             { id: 'transcribe', label: 'Audio -> Text', icon: FileAudio },
           ].map((m) => (
               <button 
                  key={m.id}
                  onClick={() => setToolMode(m.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-2 transition-all ${toolMode === m.id ? 'bg-orange-500 text-white shadow' : 'bg-white/50 text-gray-600 hover:bg-white'}`}
               >
                  <m.icon size={14} /> {m.label}
               </button>
           ))}
       </div>

       {/* Sub-Configs */}
       {toolMode === 'chat' && (
           <div className="flex justify-center gap-2">
               {[
                 { id: 'standard', label: 'Standard', icon: Zap },
                 { id: 'deep', label: 'Thinking Mode', icon: Brain },
                 { id: 'search', label: 'Web Grounding', icon: Globe },
                 { id: 'fast', label: 'Fast (Lite)', icon: Zap },
               ].map((m) => (
                   <button
                     key={m.id}
                     onClick={() => setChatMode(m.id as any)}
                     className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 ${chatMode === m.id ? 'bg-green-100 border-green-300 text-green-700' : 'bg-white/40 border-transparent text-gray-500'}`}
                   >
                     <m.icon size={10} /> {m.label}
                   </button>
               ))}
           </div>
       )}
       
       {toolMode === 'image-gen' && (
           <div className="flex justify-center gap-4 flex-wrap">
               <div className="flex items-center gap-2 bg-white/40 px-3 py-1 rounded-lg">
                   <span className="text-[10px] font-bold text-gray-500 uppercase">Ratio</span>
                   <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} className="bg-transparent text-xs font-bold outline-none">
                       {['1:1', '16:9', '9:16', '4:3', '3:4', '21:9'].map(r => <option key={r} value={r}>{r}</option>)}
                   </select>
               </div>
               <div className="flex items-center gap-2 bg-white/40 px-3 py-1 rounded-lg">
                   <span className="text-[10px] font-bold text-gray-500 uppercase">Size</span>
                   <select value={imageSize} onChange={e => setImageSize(e.target.value)} className="bg-transparent text-xs font-bold outline-none">
                       {['1K', '2K', '4K'].map(s => <option key={s} value={s}>{s}</option>)}
                   </select>
               </div>
           </div>
       )}

       {/* Main Content Area */}
       <div className="flex-1 glass-panel-light-ultra p-6 rounded-[2rem] overflow-y-auto mb-20 custom-scrollbar shadow-xl relative">
           
           {/* Upload Area for Edit/Analyze */}
           {(toolMode === 'image-edit' || (toolMode === 'chat' && chatMode === 'standard')) && (
               <div className="mb-6 flex justify-center">
                   {selectedImage ? (
                      <div className="relative rounded-xl overflow-hidden shadow-lg border-2 border-white/50 max-h-60 group">
                          <img src={selectedImage} alt="Selected" className="max-h-60 object-contain" />
                          <button onClick={() => setSelectedImage(null)} className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow"><Scan size={14}/></button>
                      </div>
                   ) : (
                      <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-orange-100/50 rounded-xl text-orange-600 font-bold text-xs hover:bg-orange-100 border border-orange-200 border-dashed">
                          <ImagePlus size={16} /> {toolMode === 'image-edit' ? 'Upload to Edit' : 'Add Ref Image'}
                      </button>
                   )}
                   <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
               </div>
           )}
           
           {/* Transcription UI */}
           {toolMode === 'transcribe' && (
               <div className="flex flex-col items-center justify-center py-10">
                   <button 
                     onClick={isRecording ? stopRecording : startRecording}
                     className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 animate-pulse shadow-red-500/50' : 'bg-orange-500 shadow-orange-500/30'}`}
                   >
                       <Mic size={40} className="text-white" />
                   </button>
                   <p className="mt-4 font-bold text-gray-500">{isRecording ? "Recording... Tap to Stop" : "Tap to Record Audio"}</p>
                   {loading && <p className="text-xs text-orange-500 mt-2">Transcribing...</p>}
               </div>
           )}

           {loading ? (
               <div className="flex flex-col items-center justify-center py-20 space-y-4">
                   <Loader2 className="animate-spin text-orange-500" size={48} />
                   <p className="text-gray-500 font-rajdhani font-bold tracking-widest animate-pulse">PROCESSING...</p>
               </div>
           ) : response ? (
               <div className="space-y-4 animate-[fadeIn_0.5s]">
                   <div className="flex gap-4">
                       <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-green-500 flex items-center justify-center font-bold text-sm text-white shrink-0">PM</div>
                       <div className="space-y-4 flex-1">
                           <div className="glass-panel-light p-6 rounded-2xl rounded-tl-none border-l-4 border-orange-500 bg-white/60">
                               <p className="leading-relaxed whitespace-pre-wrap text-gray-800 text-sm">{response.text}</p>
                           </div>
                           {response.grounding?.map((chunk: any, i: number) => (
                               <div key={i} className="bg-white/80 p-3 rounded-lg flex items-center gap-3 border border-gray-100 shadow-sm">
                                   {chunk.web?.uri?.startsWith('data:image') && <img src={chunk.web.uri} className="w-12 h-12 rounded bg-gray-100 object-cover" />}
                                   <div className="overflow-hidden">
                                       <h4 className="font-bold text-xs text-gray-700 truncate">{chunk.web?.title || "Result"}</h4>
                                       <a href={chunk.web?.uri} target="_blank" rel="noreferrer" className="text-orange-500 text-[10px] hover:underline truncate block">{chunk.web?.uri}</a>
                                   </div>
                               </div>
                           ))}
                       </div>
                   </div>
               </div>
           ) : toolMode !== 'transcribe' && (
               <div className="flex flex-col items-center justify-center h-40 opacity-40">
                   <Brain size={64} className="text-gray-400 mb-2" />
                   <p className="font-light text-sm tracking-widest uppercase">Ready to Assist</p>
               </div>
           )}
       </div>

       <BottomControlBar 
           value={input}
           onChange={setInput}
           onSend={handleSend}
           onSpeakerClick={() => {}}
           isSpeaking={isPlaying}
           isLoading={loading}
           placeholder={toolMode === 'image-gen' ? "Describe image to generate..." : "Ask me anything..."}
       />
    </div>
  );
};

export default SmartStudy;