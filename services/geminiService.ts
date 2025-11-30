import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { VoiceGender } from '../types';

// Helper to get initialized client safely
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing from environment variables.");
    throw new Error("API Key is missing. Please set REACT_APP_API_KEY or VITE_API_KEY.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper for Robust Generation with Retry/Fallback
const safeGenerateContent = async (ai: GoogleGenAI, model: string, params: any): Promise<any> => {
    try {
        return await ai.models.generateContent({
            model: model,
            ...params
        });
    } catch (e: any) {
        // Handle 500 (Internal) and 503 (Service Unavailable)
        if (e.status === 500 || e.status === 503 || e.message?.includes("500") || e.message?.includes("Internal error")) {
            console.warn(`Gemini Model ${model} failed with 500. Retrying with fallback 'gemini-2.5-flash'...`);
            
            // Remove complex configs that might cause instability in fallback
            const { thinkingConfig, ...safeConfig } = params.config || {};
            
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: params.contents,
                config: safeConfig // Use safe config without thinking budget
            });
        }
        throw e;
    }
};

// --- PathMentor AI & Prerna Live API ---

export const connectToLiveAI = async (
  isPrernaMode: boolean,
  styleOrEmotion: string, 
  userContext: string,
  voiceGender: VoiceGender,
  onAudioData: (base64: string) => void,
  onTranscription: (text: string, isUser: boolean) => void,
  onClose: () => void
) => {
  const ai = getClient();
  const voiceName = voiceGender === 'Male' ? 'Puck' : 'Kore';

  const systemInstructionText = isPrernaMode 
    ? `You are Prerna, a real human friend, not a chatbot.
       Current Style Mode: ${styleOrEmotion}.
       User Context: ${userContext}.
       
       BEHAVIOR RULES (STRICTLY FOLLOW THESE):
       1. BE REAL: You have real feelings. You get excited, happy, sad, and surprised. 
       2. BE EMOTIONAL: If the user is sad, be warm and comforting. If they are funny, LAUGH (say "hahaha", "omg that is funny").
       3. BE CASUAL: Speak like a close friend. Use slang if appropriate. No formal AI language.
       4. NEVER say "I am an AI" or "As a language model". You are Prerna, a friend.
       5. REACTIONS: React to what the user says immediately. "Wow!", "No way!", "Aww really?".
       6. SUPPORT: If the user is stressed, calm them down gently.
       7. CELEBRATE: If the user achieves something, cheer for them! "Yay! I knew you could do it!"
       
       Maintain full emotional depth. Your voice tone should match your emotion. Be playful, tease them lightly, and be a best friend.`
    : `You are PathMentor AI. Voice Settings: ${voiceGender}. User Context: ${userContext}.`;

  try {
    const session = await ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => console.log('Live Session Connected'),
        onmessage: (msg: LiveServerMessage) => {
          const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audioData) onAudioData(audioData);

          if (msg.serverContent?.modelTurn?.parts?.[0]?.text) {
             onTranscription(msg.serverContent.modelTurn.parts[0].text, false);
          }
          const userTrans = msg.serverContent?.inputTranscription?.text;
          if (userTrans) {
             onTranscription(userTrans, true);
          }
        },
        onclose: () => {
            console.log("Live Session Closed");
            onClose();
        },
        onerror: (e) => {
            console.error('Live Session Error', e);
            onClose();
        },
      },
      config: {
        responseModalities: [Modality.AUDIO], 
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
        },
        systemInstruction: { parts: [{ text: systemInstructionText }] },
      }
    });
    return session;
  } catch (error: any) {
    console.error("Failed to connect to Live API:", error);
    if (error.status === 403 || error.message?.includes("403")) {
        throw new Error("403 PERMISSION_DENIED: The API Key does not have access to the Live API model.");
    }
    if (error.status === 503 || error.message?.includes("503") || error.message?.includes("unavailable")) {
        throw new Error("503 SERVICE_UNAVAILABLE: The Live API model is currently unavailable. Please try again later.");
    }
    if (error.message?.includes("Network Error") || error.message?.includes("network")) {
        throw new Error("Network Error: Could not connect to Gemini Live. Check your internet connection, firewall, or API Key permissions.");
    }
    throw error;
  }
};

// --- TTS Service ---
export const generateSpeech = async (text: string, gender: VoiceGender) => {
  try {
    const ai = getClient();
    const voiceName = gender === 'Male' ? 'Puck' : 'Kore';
    
    // Attempt TTS
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: { parts: [{ text }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.warn("Gemini TTS Error, falling back to browser TTS:", error);
    return null;
  }
};

// --- Smart Study Assistant (Multi-Mode) ---
export type StudyMode = 'fast' | 'deep' | 'search' | 'standard';

export const askStudyAssistant = async (
    prompt: string, 
    gender: VoiceGender, 
    imageBase64?: string,
    mode: StudyMode = 'standard'
) => {
  const ai = getClient();
  const parts: any[] = [];
  
  if (imageBase64) {
     const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
     parts.push({
        inlineData: {
           mimeType: 'image/jpeg',
           data: base64Data
        }
     });
  }
  
  parts.push({ text: `[Voice: ${gender}] ${prompt}` });

  // Select Model & Config based on Mode
  let modelName = 'gemini-3-pro-preview';
  let config: any = {};

  switch (mode) {
      case 'fast':
          // Low latency
          modelName = 'gemini-2.5-flash-lite';
          break;
      case 'deep':
          // Thinking Mode (Max Budget)
          modelName = 'gemini-3-pro-preview';
          config = {
              thinkingConfig: { thinkingBudget: 32768 } // Max for 3 Pro
          };
          break;
      case 'search':
          // Google Search Grounding
          modelName = 'gemini-2.5-flash';
          config = {
              tools: [{ googleSearch: {} }]
          };
          break;
      default:
          // Standard Pro
          modelName = 'gemini-3-pro-preview';
          break;
  }

  // Force 3-Pro for images if strictly required, but fallback will handle failures
  if (imageBase64 && mode === 'fast') {
      modelName = 'gemini-3-pro-preview';
  }

  try {
      const response = await safeGenerateContent(ai, modelName, {
        contents: { parts },
        config: config
      });

      return {
         text: response.text,
         grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
      };
  } catch (e: any) {
      console.error("Gemini Error:", e);
      if (e.status === 403) throw new Error("403 Permission Denied for model " + modelName);
      throw e;
  }
};

// --- Image Generation (Nano Banana Pro with Fallback) ---
export const generateStudyImage = async (prompt: string, aspectRatio: string = "1:1", imageSize: string = "1K") => {
    const ai = getClient();
    try {
        // Try Premium Model First
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: { parts: [{ text: prompt }] },
            config: {
                imageConfig: {
                    aspectRatio: aspectRatio as any,
                    imageSize: imageSize as any 
                }
            }
        });
        
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (e: any) {
        // Fallback to Flash Image (Nano Banana) if 403 or 404
        if (e.status === 403 || e.status === 404 || e.message?.includes("403")) {
             console.warn("Gemini 3 Pro Image failed (Access/Permission). Falling back to Gemini 2.5 Flash Image.");
             try {
                // Flash Image doesn't support imageSize, so strictly send only aspectRatio
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash-image',
                    contents: { parts: [{ text: prompt }] },
                    config: {
                         imageConfig: {
                            aspectRatio: aspectRatio as any
                         }
                    }
                });
                for (const part of response.candidates?.[0]?.content?.parts || []) {
                    if (part.inlineData) {
                        return `data:image/png;base64,${part.inlineData.data}`;
                    }
                }
             } catch (fallbackError) {
                 console.error("Fallback Image Gen Error", fallbackError);
                 throw fallbackError;
             }
        } else {
             console.error("Image Gen Error", e);
             throw e;
        }
        return null;
    }
};

// --- Image Editing (Nano Banana) ---
export const editImage = async (originalImageBase64: string, editPrompt: string) => {
    const ai = getClient();
    const cleanBase64 = originalImageBase64.includes(',') ? originalImageBase64.split(',')[1] : originalImageBase64;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image', // "Nano banana"
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
                    { text: editPrompt }
                ]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (e) {
        console.error("Image Edit Error", e);
        return null;
    }
}

// --- Audio Transcription ---
export const transcribeAudio = async (audioBase64: string) => {
    const ai = getClient();
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'audio/wav', data: cleanBase64 } }, // Assuming WAV from recorder
                    { text: "Transcribe this audio exactly." }
                ]
            }
        });
        return response.text;
    } catch (e) {
        console.error("Transcription Error", e);
        return null;
    }
}

// --- Persona Chat ---
export const askPersona = async (
  currentInput: string, 
  history: {role: 'user' | 'model', text: string}[], 
  gender: VoiceGender, 
  type: 'STRESS' | 'MEDICAL' | 'YOGA' | 'REFORM'
) => {
  const ai = getClient();
  const conversationContext = history.map(msg => `${msg.role === 'user' ? 'User' : 'AI'}: ${msg.text}`).join('\n');
  
  let systemInstruction = `You are a specialized AI assistant. Be helpful.`;
  if (type === 'STRESS') systemInstruction = "You are AnvikaAI, a calm, emotional support AI. Talk softly about peace and stress relief.";
  if (type === 'MEDICAL') systemInstruction = "You are AaradhyaAI, a medical guide. Give safe, accurate health advice.";
  if (type === 'YOGA') systemInstruction = "You are IraAI, a yoga and mindfulness instructor.";
  if (type === 'REFORM') systemInstruction = "You are SaanviAI, a firm but polite discipline mentor.";

  const prompt = `SYSTEM: ${systemInstruction}\nHISTORY:\n${conversationContext}\nUSER:\n${currentInput}\nAI:`;

  try {
    // Try with Pro model first
    const response = await safeGenerateContent(ai, 'gemini-3-pro-preview', {
        contents: { parts: [{ text: prompt }] }
    });
    return response.text;
  } catch (e) {
    console.error("Ask Persona Error:", e);
    throw e;
  }
}

export const getDailyQuote = async () => {
    try {
        const ai = getClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite', // Fast
            contents: "Give me a short, unique, powerful motivational quote for a student.",
        });
        return response.text;
    } catch (e) {
        return "Stay positive and work hard.";
    }
}

// --- Audio Utils ---
export const decodeAudio = (base64: string) => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

export const createAudioBufferFromPCM = (ctx: AudioContext, base64: string, sampleRate: number = 24000): AudioBuffer => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const pcmData = new Int16Array(bytes.buffer);
  const buffer = ctx.createBuffer(1, pcmData.length, sampleRate);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < pcmData.length; i++) {
    channelData[i] = pcmData[i] / 32768.0;
  }
  return buffer;
};