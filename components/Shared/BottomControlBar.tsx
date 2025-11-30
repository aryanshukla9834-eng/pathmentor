import React from 'react';
import { useAppContext } from '../../App';
import { Mic, Send, Loader2 } from 'lucide-react';

interface BottomControlBarProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onMicClick?: () => void; // Optional custom mic handler, otherwise internal STT
  onSpeakerClick: () => void; // No longer used for manual toggle, but kept for interface compatibility if needed
  isSpeaking: boolean;
  isLoading?: boolean;
  placeholder?: string;
}

const BottomControlBar: React.FC<BottomControlBarProps> = ({
  value,
  onChange,
  onSend,
  onMicClick,
  onSpeakerClick,
  isSpeaking,
  isLoading = false,
  placeholder = "Ask PathMentor AI..."
}) => {
  const { voiceGender, setVoiceGender } = useAppContext();

  const handleSTT = () => {
    if (onMicClick) {
        onMicClick();
        return;
    }
    
    // Default STT Logic
    if ('webkitSpeechRecognition' in window) {
        const recognition = new (window as any).webkitSpeechRecognition();
        recognition.lang = 'en-US';
        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            onChange(transcript);
        };
        recognition.start();
    } else {
        alert("Voice input not supported in this browser.");
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.value);
  };

  return (
    <div className="fixed bottom-16 md:bottom-0 right-0 left-0 md:left-20 lg:left-64 z-40 bg-white/60 backdrop-blur-md border-t border-white/40 px-6 py-3 shadow-[0_-5px_30px_rgba(0,0,0,0.02)]">
       <div className="max-w-4xl mr-auto flex items-center gap-3">
          
          {/* 1. Male/Female Voice Toggle */}
          <div className="flex flex-col gap-1 shrink-0">
             <div className="flex bg-white/50 rounded-lg p-1 h-10 items-center border border-gray-100 shadow-sm">
                  <button 
                    onClick={() => setVoiceGender('Male')}
                    className={`px-3 py-1 rounded-md text-[10px] md:text-xs font-bold transition-all h-full flex items-center tracking-wider ${voiceGender === 'Male' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    M
                  </button>
                  <button 
                    onClick={() => setVoiceGender('Female')}
                    className={`px-3 py-1 rounded-md text-[10px] md:text-xs font-bold transition-all h-full flex items-center tracking-wider ${voiceGender === 'Female' ? 'bg-pink-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    F
                  </button>
             </div>
          </div>

          {/* 2. Text Input Box - 50% width and docked left */}
          <div className="w-1/2 relative group">
             <input 
                value={value}
                onChange={handleInputChange}
                onKeyDown={(e) => e.key === 'Enter' && !isLoading && onSend()}
                placeholder={placeholder}
                className="w-full h-10 bg-white/80 border border-gray-200 rounded-xl px-4 focus:border-orange-500/50 focus:bg-white focus:shadow-sm outline-none text-gray-800 placeholder-gray-400 transition-all font-light tracking-wide text-sm relative z-10"
                disabled={isLoading}
             />
             {isLoading && (
                 <div className="absolute right-3 top-2.5 z-20">
                     <Loader2 className="animate-spin text-orange-500" size={16} />
                 </div>
             )}
          </div>

          {/* 3. Mic Button */}
          <button 
            onClick={handleSTT}
            className="h-10 w-10 rounded-xl bg-white hover:bg-gray-50 flex items-center justify-center text-gray-500 transition-all active:scale-95 border border-gray-200 shadow-sm"
            title="Speak"
          >
            <Mic size={18} />
          </button>

          {/* 4. Send Button (Replaces Speaker) */}
          {value && (
             <button 
                onClick={onSend} 
                disabled={isLoading}
                className="h-10 w-10 rounded-xl bg-gradient-to-r from-orange-500 to-green-600 flex items-center justify-center text-white shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:grayscale border border-white/20"
             >
                <Send size={16} />
             </button>
          )}

       </div>
    </div>
  );
};

export default BottomControlBar;