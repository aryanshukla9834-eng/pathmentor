
import React, { useState, useEffect, useRef } from 'react';
import { PrernaEmotion, ChatMessage } from '../../types';
import { connectToLiveAI, decodeAudio, generateSpeech, askStudyAssistant } from '../../services/geminiService';
import { Mic, StopCircle, Power, Loader2, Play } from 'lucide-react';
import { useAppContext } from '../../App';

const PrernaChat = () => {
  const { voiceGender } = useAppContext();
  const [selectedStyle, setSelectedStyle] = useState<PrernaEmotion>(PrernaEmotion.Adaptive);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false); 
  const [isStandby, setIsStandby] = useState(true); 
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  // Refs for Audio
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const sessionRef = useRef<any>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Wake Word Recognition Ref
  const recognitionRef = useRef<any>(null);
  const stateRef = useRef({ isConnected: false, isConnecting: false, isStandby: true });

  useEffect(() => {
    stateRef.current = { isConnected, isConnecting, isStandby };
    
    // Manage Recognition State
    if (isStandby && !isConnected && !isConnecting) {
        startWakeWordListener();
    } else {
        stopWakeWordListener();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, isStandby, isConnecting]);

  const startWakeWordListener = () => {
    if (!('webkitSpeechRecognition' in window)) {
        console.warn("Speech Recognition not supported in this browser.");
        return;
    }
    try {
        if (!recognitionRef.current) {
            initSpeechRecognition();
        }
        // Check if already started to avoid errors
        recognitionRef.current?.start();
    } catch(e) {
        // Ignore error if already started
        console.debug("Speech recognition start ignored:", e);
    }
  };

  const stopWakeWordListener = () => {
    try { recognitionRef.current?.stop(); } catch(e) {}
  };

  const initSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window) {
        const SpeechRecognition = (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false; // Restart on end for robustness
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onresult = (event: any) => {
            if (!event.results || !event.results.length) return;
            const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
            console.log("Standby Heard:", transcript);
            
            if (transcript.includes('hello prerna') || transcript.includes('halo prerna') || transcript.includes('hello')) {
                console.log("Wake Word Detected!");
                startPrerna();
            }
        };

        recognitionRef.current.onerror = (event: any) => {
            console.warn("Speech Recognition Error:", event.error);
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                 // Stop trying if permission denied
                 return;
            }
        };

        recognitionRef.current.onend = () => {
            // Auto restart if still in standby to create a continuous loop
            if (stateRef.current.isStandby && !stateRef.current.isConnected && !stateRef.current.isConnecting) {
                setTimeout(() => {
                    try { recognitionRef.current?.start(); } catch(e) {}
                }, 200);
            }
        };
    }
  };

  useEffect(() => {
    initSpeechRecognition();
    return () => fullCleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fullCleanup = () => {
      disconnectLiveSession();
      setIsStandby(false);
      stopWakeWordListener();
  };

  const disconnectLiveSession = () => {
    if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
    }
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }
    if (processorRef.current) {
        try { processorRef.current.disconnect(); } catch (e) {}
        processorRef.current = null;
    }
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close().catch(console.error);
        inputAudioContextRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
        audioContextRef.current = null;
    }
    
    setIsConnected(false);
    setIsConnecting(false);
    setIsPlaying(false);
    setIsThinking(false);
    sessionRef.current = null;
    nextStartTimeRef.current = 0;
  };

  const toggleVoiceMode = () => {
      if (isConnected || isConnecting) {
          // Manual disconnect -> Go to Standby
          disconnectLiveSession();
          setIsStandby(true);
      } else {
          // Manual connect -> Skip standby and start immediately
          startPrerna();
      }
  };

  // Toggle standby mode specifically (Top-Left Button)
  const toggleStandbyListening = () => {
      if (!isStandby && !isConnected && !isConnecting) {
          setIsStandby(true);
          startWakeWordListener();
      } else if (isStandby) {
          setIsStandby(false);
          stopWakeWordListener();
      }
  };

  const startPrerna = async () => {
    if (isConnected || isConnecting) return;
    
    // Check Connectivity First
    if (!navigator.onLine) {
        alert("You are offline. Please check your internet connection.");
        return;
    }
    
    // Cleanup any existing session state before starting
    disconnectLiveSession();

    // IMMEDIATE VISUAL FEEDBACK
    setIsConnecting(true); 
    setIsStandby(false); 
    stopWakeWordListener();
    setIsThinking(true);
    
    try {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        await audioContextRef.current.resume();
        nextStartTimeRef.current = audioContextRef.current.currentTime;
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;

        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
        } catch (err) {
            alert("Microphone access is required.");
            setIsThinking(false);
            setIsConnecting(false);
            setIsStandby(true);
            return;
        }
        
        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        await inputAudioContextRef.current.resume();

        const source = inputAudioContextRef.current.createMediaStreamSource(stream);
        processorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
        const silentGain = inputAudioContextRef.current.createGain();
        silentGain.gain.value = 0;

        source.connect(processorRef.current);
        processorRef.current.connect(silentGain);
        silentGain.connect(inputAudioContextRef.current.destination);
        
        try {
             if (!process.env.API_KEY) throw new Error("API Key missing");
             const session = await connectToLiveAI(
              true, 
              selectedStyle,
              "User is interacting with Prerna. If User says 'Bye Prerna', acknowledge it briefly and then stop speaking.",
              voiceGender, 
              (base64Audio) => {
                 const audioData = decodeAudio(base64Audio);
                 playAudio(audioData);
                 setIsThinking(false);
              },
              (text, isUser) => {
                  if (isUser) {
                      addMessage('user', text);
                      setIsThinking(true);
                      
                      // SLEEP WORD DETECTION
                      if (text.toLowerCase().includes('bye prerna') || text.toLowerCase().includes('goodbye prerna')) {
                          console.log("Sleep Word Detected");
                          setTimeout(() => {
                              disconnectLiveSession();
                              setIsStandby(true); // Return to idle/standby
                          }, 2000);
                      }
                  } else {
                      addMessage('model', text);
                  }
              },
              () => {
                  disconnectLiveSession();
                  setIsStandby(true);
              }
            );
            sessionRef.current = session;
        } catch (netErr: any) {
            console.error("Connection Error", netErr);
            
            // Check for 403 specifically
            if (netErr.message?.includes("403") || netErr.status === 403) {
                 alert("Access Denied (403). Your API Key does not have permission to access the Live API model 'gemini-2.5-flash-native-audio-preview-09-2025'. Please check your Google Cloud project settings.");
            } else if (netErr.message?.includes("503") || netErr.message?.includes("unavailable")) {
                 alert("Service Unavailable (503). The Live API is currently experiencing high traffic. Please try again in a few seconds.");
            } else if (netErr.message?.includes("Network Error")) {
                 alert("Network Error: Unable to connect to Gemini Live. Please check your internet connection or firewall/antivirus settings.");
            } else {
                 alert(`Connection failed: ${netErr.message || "Unknown error"}`);
            }

            disconnectLiveSession();
            setIsStandby(true);
            return;
        }
        
        if (processorRef.current) {
            processorRef.current.onaudioprocess = (e) => {
                if (!sessionRef.current || !processorRef.current) return; 
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmData = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) {
                    let s = Math.max(-1, Math.min(1, inputData[i]));
                    pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                }
                let binary = '';
                const bytes = new Uint8Array(pcmData.buffer);
                const len = bytes.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                const b64 = btoa(binary);
                try {
                    sessionRef.current.sendRealtimeInput({
                        media: { mimeType: 'audio/pcm;rate=16000', data: b64 }
                    });
                } catch(err) { console.error(err); }
            };
        }

        setIsConnected(true);
        setIsConnecting(false); // Fully connected now
        setIsThinking(false);
        drawWaveform();

    } catch (err: any) {
        console.error("Start Prerna Error", err);
        
        if (err.message?.includes("403") || err.status === 403) {
             alert("Access Denied (403). Check API permissions.");
        }

        setIsThinking(false);
        setIsConnecting(false);
        disconnectLiveSession();
        setIsStandby(true);
    }
  };

  const playAudio = async (data: Uint8Array) => {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
      if (audioContextRef.current.state === 'suspended') await audioContextRef.current.resume();
      
      if (!analyserRef.current) {
          analyserRef.current = audioContextRef.current.createAnalyser();
          analyserRef.current.fftSize = 256;
      }

      setIsPlaying(true);
      
      const buffer = audioContextRef.current.createBuffer(1, data.length / 2, 24000);
      const channelData = buffer.getChannelData(0);
      
      // Correct buffer alignment for Int16
      const dataInt16 = new Int16Array(data.buffer);
      for(let i=0; i<dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;

      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(analyserRef.current);
      analyserRef.current.connect(audioContextRef.current.destination);
      
      const currentTime = audioContextRef.current.currentTime;
      if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
      
      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += buffer.duration;
      
      source.onended = () => {
          if (audioContextRef.current && audioContextRef.current.currentTime >= nextStartTimeRef.current) {
              setIsPlaying(false);
          }
      };
      if(!animationRef.current) drawWaveform();
  };

  const drawWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const draw = () => {
       animationRef.current = requestAnimationFrame(draw);
       analyserRef.current!.getByteTimeDomainData(dataArray);
       ctx.clearRect(0, 0, canvas.width, canvas.height);
       
       const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
       gradient.addColorStop(0, '#d946ef'); // Magenta
       gradient.addColorStop(0.5, '#10b981'); // Green
       gradient.addColorStop(1, '#ff9933'); // Orange
       ctx.strokeStyle = gradient;
       ctx.lineWidth = 4;
       ctx.shadowBlur = 12;
       ctx.shadowColor = '#d946ef';
       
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
  
  const addMessage = (role: 'user' | 'model', text: string) => {
      setMessages(prev => [...prev, { id: Date.now().toString(), role, text, timestamp: new Date() }]);
  };

  const isActive = isConnected || isConnecting;

  return (
    <div className={`h-full flex flex-col relative max-w-5xl mx-auto rounded-[3rem] overflow-hidden shadow-2xl transition-all duration-1000 bg-white`}>
       
       {/* DYNAMIC BACKGROUND LAYER */}
       <div className="absolute inset-0 overflow-hidden pointer-events-none">
           {/* Base Gradient - Idle State */}
           <div className={`absolute inset-0 bg-gradient-to-br from-fuchsia-50/50 via-violet-50/50 to-teal-50/50 transition-opacity duration-1000 ${isActive ? 'opacity-0' : 'opacity-100'}`}></div>

           {/* Wave Ribbons - Active State */}
           <div className={`absolute inset-0 transition-opacity duration-1000 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
               <div className="absolute top-[20%] left-[-10%] w-[120%] h-[60%] bg-fuchsia-500/10 blur-[80px] rounded-[50%] animate-ribbon-flow"></div>
               <div className="absolute top-[30%] left-[-10%] w-[120%] h-[50%] bg-violet-600/10 blur-xl rounded-[50%] animate-ribbon-flow" style={{animationDelay: '-2s'}}></div>
               
               {/* Glowing Particles/Dots traveling */}
               {isActive && (
                 <>
                    <div className="absolute top-[40%] left-0 w-2 h-2 bg-fuchsia-400 rounded-full shadow-[0_0_10px_currentColor] animate-dot-travel"></div>
                    <div className="absolute top-[50%] left-0 w-3 h-3 bg-violet-400 rounded-full shadow-[0_0_15px_currentColor] animate-dot-travel" style={{animationDelay: '1s'}}></div>
                 </>
               )}
           </div>
       </div>

       {/* Overlay Gradient for Text Readability */}
       <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/20 to-transparent pointer-events-none"></div>

       {/* Top Left Button: Switch listening mode */}
       <div className="absolute top-6 left-6 z-50">
           <button 
               onClick={toggleStandbyListening}
               className={`px-4 py-2 md:px-6 md:py-3 rounded-full font-bold tracking-widest uppercase transition-all shadow-lg flex items-center gap-2 md:gap-3 text-xs md:text-sm ${isStandby ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
           >
               <Mic size={16} className={isStandby ? "animate-pulse" : ""} />
               Switch on listening for Hello Prerna
           </button>
       </div>

       {/* Main Content: Centered Visualizer */}
       <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 h-full">
           
           {/* Central Orb - Abstract Liquid Wave Visualizer */}
           <div className={`relative w-72 h-72 md:w-96 md:h-96 flex items-center justify-center transition-all duration-700 rounded-full overflow-hidden border-4 border-white/50 bg-gray-50 shadow-2xl`}>
               
               {/* Abstract Fluid Multi-Color Gradient Visualizer */}
               <div 
                   className={`absolute inset-0 transition-all duration-1000 ${isActive ? 'animate-liquid-multi-color-flow opacity-100' : 'opacity-80'}`}
                   style={{ 
                       background: 'linear-gradient(45deg, #ef4444, #22c55e, #eab308, #3b82f6, #ec4899, #d946ef, #6b7280)',
                       backgroundSize: '400% 400%'
                   }}
               ></div>
               
               {/* Light Sheen Overlay (Internal Animation) */}
               {isActive && (
                   <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent w-[200%] animate-sheen-flow pointer-events-none mix-blend-overlay"></div>
               )}
               
               {/* Glass Overlay */}
               <div className="absolute inset-0 rounded-full bg-white/10 backdrop-blur-[1px]"></div>

               {/* Canvas Waveform (Only Active & Speaking) */}
               {isActive && (
                   <div className="absolute inset-0 flex items-center justify-center opacity-90 z-20 mix-blend-overlay">
                       <canvas ref={canvasRef} width="300" height="150" className="w-full h-full" />
                   </div>
               )}
               
               {/* Thinking Indicator */}
               {isThinking && !isPlaying && isActive && (
                   <div className="absolute inset-0 z-50 flex items-center justify-center">
                       <div className="gemini-dots scale-150 p-4 rounded-full bg-white/30 backdrop-blur-md shadow-lg border border-white/50">
                           <span className="bg-pink-500"></span><span className="bg-orange-500"></span><span className="bg-green-500"></span>
                       </div>
                   </div>
               )}
           </div>
           
           {/* Text Group */}
           <div className="mt-10 text-center relative z-20 space-y-4">
                <h2 className="text-5xl md:text-7xl font-bold font-rajdhani text-transparent bg-clip-text bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 drop-shadow-sm tracking-widest uppercase">
                    PRERNA
                </h2>
                
                {/* Status Text with Color Animation */}
                <div className="flex items-center justify-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : isStandby ? 'bg-orange-500 animate-bounce' : 'bg-gray-400'}`}></span>
                    <p className={`text-xl md:text-2xl font-extrabold tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-pink-500 to-green-500 ${isStandby && !isActive ? 'animate-color-shift' : 'text-gray-400'}`}>
                        {isConnecting ? "Waking Up..." : isActive ? (isPlaying ? "Speaking..." : "Active") : isStandby ? 'Idle - Say "Hello Prerna"' : "Off"}
                    </p>
                </div>
           </div>
       </div>
    </div>
  );
};

export default PrernaChat;
