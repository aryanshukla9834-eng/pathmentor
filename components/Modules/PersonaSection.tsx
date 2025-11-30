import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../../App';
import { askPersona, generateSpeech, createAudioBufferFromPCM } from '../../services/geminiService';
import { saveSession } from '../../services/storageService';
import { ShieldCheck, Activity, Leaf, Waves, Sparkles } from 'lucide-react';
import BottomControlBar from '../Shared/BottomControlBar';

interface PersonaSectionProps {
  type: 'STRESS' | 'MEDICAL' | 'YOGA' | 'REFORM';
}

const PersonaSection: React.FC<PersonaSectionProps> = ({ type }) => {
  const { voiceGender, user } = useAppContext();
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Ref to track speaking start time for timeouts
  const speakingStartTimeRef = useRef<number>(0);

  useEffect(() => {
    if (input.length > 0 && isSpeaking) {
      stopAudio();
    }
  }, [input]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (messages.length > 0 && sessionId && user) {
        saveSession({
            id: sessionId,
            userEmail: user.email, // Link session to current user
            type: type,
            personaName: getPersonaDetails().name,
            date: new Date().toISOString(),
            preview: messages[messages.length - 1].text.substring(0, 50) + '...',
            messages: messages
        });
    }
  }, [messages, sessionId, type, user]);

  useEffect(() => {
    setSessionId(Date.now().toString());
    return () => {
      stopAudio();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
      }
    };
  }, [type]);

  const stopAudio = () => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (e) {}
      sourceRef.current = null;
    }
    window.speechSynthesis.cancel();
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
    }
    setIsSpeaking(false);
  };

  const drawWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const draw = () => {
       animationFrameRef.current = requestAnimationFrame(draw);
       analyserRef.current!.getByteTimeDomainData(dataArray);
       ctx.clearRect(0, 0, canvas.width, canvas.height);
       ctx.lineWidth = 3;
       if (type === 'STRESS') ctx.strokeStyle = '#3b82f6';
       else if (type === 'REFORM') ctx.strokeStyle = '#f97316';
       else if (type === 'MEDICAL') ctx.strokeStyle = '#10b981';
       else ctx.strokeStyle = '#eab308';
       
       ctx.lineCap = 'round';
       ctx.shadowBlur = 4;
       ctx.shadowColor = ctx.strokeStyle;

       ctx.beginPath();
       const sliceWidth = canvas.width * 1.0 / bufferLength;
       let x = 0;
       for(let i = 0; i < bufferLength; i++) {
           const v = dataArray[i] / 128.0;
           const y = v * canvas.height / 2;
           if(i === 0) ctx.moveTo(x, y);
           else ctx.lineTo(x, y);
           x += sliceWidth;
       }
       ctx.lineTo(canvas.width, canvas.height / 2);
       ctx.stroke();
    };
    draw();
  };

  const fallbackTTS = (text: string) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.1; // Slightly feminine default
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes('Google US English') || v.name.includes('Female'));
      if (preferred) utterance.voice = preferred;
      
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
      utterance.onend = () => {
          setIsSpeaking(false);
          // For Aaradhya (Medical), we stop animation 1s after reply finishes
          if (type === 'MEDICAL') {
             setTimeout(() => { /* Animation already bound to isSpeaking, logic handled in render */ }, 1000);
          }
      };
  };

  const playResponse = async (text: string) => {
    stopAudio(); 
    try {
        const audioBase64 = await generateSpeech(text, 'Female');
        if (!audioBase64) {
             fallbackTTS(text);
             return;
        }

        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
            audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        if (audioCtxRef.current.state === 'suspended') {
            await audioCtxRef.current.resume();
        }

        const buffer = createAudioBufferFromPCM(audioCtxRef.current, audioBase64);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        const analyser = audioCtxRef.current.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyser.connect(audioCtxRef.current.destination);
        analyserRef.current = analyser;
        sourceRef.current = source;
        source.start(0);
        setIsSpeaking(true);
        speakingStartTimeRef.current = Date.now();
        drawWaveform();
        source.onended = () => {
            setIsSpeaking(false);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            sourceRef.current = null;
        };
    } catch (e) {
        console.error("Audio playback error, trying fallback", e);
        fallbackTTS(text);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userText = input;
    stopAudio(); 
    const newHistory = [...messages, { role: 'user' as const, text: userText }];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);
    try {
      const responseText = await askPersona(userText, newHistory, 'Female', type);
      const finalText = responseText || "I am listening...";
      setMessages(prev => [...prev, { role: 'model', text: finalText }]);
      playResponse(finalText);
    } catch (error: any) {
      console.error(error);
      let errText = "I apologize, I am having trouble connecting to my consciousness.";
      if (error.message?.includes("403") || error.status === 403) {
          errText = "Access Denied (403). Please check your API key permissions.";
      }
      setMessages(prev => [...prev, { role: 'model', text: errText }]);
      playResponse(errText);
    } finally {
      setIsLoading(false);
    }
  };

  const getPersonaDetails = () => {
    switch(type) {
      case 'STRESS': return { 
          name: 'AnvikaAI', 
          icon: Waves, 
          color: 'text-blue-500', 
          bgClass: 'bg-quadrant-4', // Quad 4 (Bottom-Right) - Bokeh
          desc: 'Calm Emotional Support',
          bubbleModel: 'bg-blue-50/80 border-blue-200 backdrop-blur-sm' 
      };
      case 'REFORM': return { 
          name: 'SaanviAI', 
          icon: ShieldCheck, 
          color: 'text-orange-500', 
          bgClass: 'bg-quadrant-3', // Quad 3 (Bottom-Left) - Blue/White
          desc: 'Reform & Guidance',
          bubbleModel: 'bg-orange-50/80 border-orange-200 backdrop-blur-sm' 
      };
      case 'MEDICAL': return { 
          name: 'AaradhyaAI', 
          icon: Activity, 
          color: 'text-emerald-500', 
          bgClass: 'bg-quadrant-1', // Quad 1 (Top-Left) - Pink/Medical
          desc: 'Medical Advice',
          bubbleModel: 'bg-emerald-50/80 border-emerald-200 backdrop-blur-sm' 
      };
      case 'YOGA': return { 
          name: 'IraAI', 
          icon: Leaf, 
          color: 'text-yellow-500', 
          bgClass: 'bg-quadrant-2', // Quad 2 (Top-Right) - Nature
          desc: 'Yoga & Breathing',
          bubbleModel: 'bg-yellow-50/80 border-yellow-200 backdrop-blur-sm' 
      };
    }
  };

  const { name, icon: Icon, color, bgClass, desc, bubbleModel } = getPersonaDetails();

  // Logic for Ira's specific animation speed (Quad 2)
  const getAnimationStyles = () => {
      if (type === 'YOGA') { // Ira
          return {
              animationName: 'wave-horizontal',
              animationDuration: isSpeaking ? '3s' : '10s', // Fast accel when speaking
              opacity: isSpeaking ? 0.2 : 0.1, // Green band reduction/adjust
              filter: 'blur(4px)',
          };
      } else if (type === 'STRESS') { // Anvika (Quad 4 - Bokeh)
          return {
              animationName: 'bokeh-drift',
              animationDuration: isSpeaking ? '15s' : '0s', // Only move when speaking
              opacity: 0.22,
              filter: 'blur(2px)',
          };
      } else if (type === 'REFORM') { // Saanvi (Quad 3 - Blue/White)
          return {
              animationName: 'wave-horizontal',
              animationDuration: '12s',
              opacity: isSpeaking ? 0.15 : 0.05, // Fade when silent
              filter: 'blur(5px)',
          };
      } else if (type === 'MEDICAL') { // Aaradhya (Quad 1 - Pink)
          return {
              animationName: 'wave-vertical',
              animationDuration: '4s',
              opacity: isSpeaking ? 0.14 : 0, // Stop animation when finished (opacity 0 hides it)
              filter: 'blur(3px)',
              transition: 'opacity 1s ease', // 1s fade out
          };
      }
      return {};
  };

  const animStyle = getAnimationStyles();

  return (
    <div className={`h-full flex flex-col relative max-w-5xl mx-auto rounded-[3rem] overflow-hidden glass-panel-ultra shadow-xl transition-all duration-500 bg-white/70`}>
      
      {/* Quadrant Background Layer */}
      <div className={`absolute inset-0 bg-quadrant-base ${bgClass}`} style={animStyle}></div>
      
      {/* Subtle Background Elements */}
      <div className="absolute top-0 right-0 p-20 opacity-10 animate-pulse pointer-events-none">
          <Icon size={300} className="text-gray-300" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center pt-10 pb-6 gap-6">
        <div className={`relative w-48 h-48 flex items-center justify-center`}>
            <canvas ref={canvasRef} width="200" height="100" className={`absolute inset-0 w-full h-full pointer-events-none opacity-80 rounded-full z-0 ${isSpeaking ? 'block' : 'hidden'}`} />
            
            {/* Visualizer Animations */}
            {isSpeaking && type === 'STRESS' && (
                 <>
                   {/* Multi-layered calming waves for Anvika */}
                   <div className="absolute inset-[-10px] rounded-full border border-blue-200/60 opacity-0 animate-wave-ripple" style={{animationDelay: '0s', animationDuration: '3s'}}></div>
                   <div className="absolute inset-[-15px] rounded-full border border-blue-300/40 opacity-0 animate-wave-ripple" style={{animationDelay: '1s', animationDuration: '3s'}}></div>
                   <div className="absolute inset-[-20px] rounded-full border border-indigo-200/30 opacity-0 animate-wave-ripple" style={{animationDelay: '2s', animationDuration: '3s'}}></div>
                 </>
            )}
            {isSpeaking && type === 'REFORM' && (
                 <div className="absolute inset-[-20px] border border-orange-500/50 rounded-lg animate-geo-pulse"></div>
            )}
            {isSpeaking && type === 'MEDICAL' && (
                 <svg className="absolute inset-[-30%] w-[160%] h-[160%] animate-ekg-draw overflow-visible opacity-80" viewBox="0 0 100 100">
                    <path d="M0 50 L20 50 L25 30 L35 70 L40 50 L60 50 L65 20 L75 80 L80 50 L100 50" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="200" strokeDashoffset="200" />
                 </svg>
            )}
            {isSpeaking && type === 'YOGA' && (
                 <div className="absolute inset-[-15px] border border-yellow-400/50 border-dashed rounded-full animate-mandala-rotate"></div>
            )}
            
            {/* Main Avatar Aura */}
            <div className={`relative z-10 p-6 rounded-full bg-white shadow-2xl backdrop-blur-md border border-white transition-all duration-500 ${isSpeaking ? 'scale-110 shadow-orange-500/20' : 'scale-100 shadow-gray-200'}`}>
               <Icon size={56} className={color + " drop-shadow-sm"} />
            </div>

            {isSpeaking && (
               <div className="absolute -bottom-4 z-20 bg-white px-4 py-1.5 rounded-full shadow-lg border border-orange-100 backdrop-blur">
                  <div className="gemini-dots scale-75"><span></span><span></span><span></span></div>
               </div>
            )}
        </div>

        <div className="text-center">
           <h2 className={`text-4xl font-bold font-rajdhani tracking-wide ${color} drop-shadow-sm`}>{name}</h2>
           <p className="text-gray-500 font-medium text-sm tracking-widest uppercase mt-1">{desc}</p>
        </div>
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto pb-4 px-4 md:px-12 space-y-6 custom-scrollbar scroll-smooth">
        {messages.length === 0 ? (
           <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <Sparkles size={32} className={`${color} opacity-40 animate-pulse`} />
              <p className="text-xs font-bold tracking-[0.2em] uppercase opacity-60">Begin Session</p>
           </div>
        ) : (
           messages.map((msg, idx) => (
             <div key={idx} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-[fadeIn_0.5s_ease-out]`}>
                <div className={`max-w-[85%] md:max-w-[70%] p-6 rounded-[2rem] shadow-sm backdrop-blur-md ${msg.role === 'user' ? 'bg-white text-gray-800 border border-gray-100 rounded-br-none shadow-md' : `${bubbleModel} text-gray-800 border rounded-bl-none shadow-sm`}`}>
                   <p className="whitespace-pre-wrap leading-relaxed text-lg font-light">{msg.text}</p>
                </div>
             </div>
           ))
        )}
        {isLoading && (
           <div className="flex justify-start w-full">
              <div className={`p-4 rounded-3xl rounded-bl-none flex items-center gap-3 bg-white/60 backdrop-blur border border-white`}>
                 <p className="text-xs opacity-70 italic text-gray-500 font-medium tracking-wide">{name} is thinking...</p>
                 <div className="gemini-dots"><span></span><span></span><span></span></div>
              </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="h-28"></div>

      <BottomControlBar 
        value={input}
        onChange={(val) => setInput(val)}
        onSend={handleSend}
        onSpeakerClick={() => {}} 
        isSpeaking={isSpeaking}
        isLoading={isLoading}
        placeholder={`Talk to ${name}...`}
      />
    </div>
  );
};

export default PersonaSection;