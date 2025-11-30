

export interface User {
  name: string;
  classGrade: string;
  section: string;
  gender: string;
  age: number;
  email: string;
  xp: number;
  level: number;
  badges: string[];
  dob?: string;
  photoURL?: string; // Google Profile Picture
  // Real-time tracking stats
  stats: {
    focusMinutes: number;
    tasksCompleted: number;
    tasksTotal: number;
  };
}

export type VoiceGender = 'Male' | 'Female';

export enum PrernaEmotion {
  Adaptive = 'Adaptive (Auto-Detect)',
  Aarohi = 'Happy (Aarohi)',
  Meera = 'Sad/Empathetic (Meera)',
  Anaya = 'Emotional/Caring (Anaya)',
  Vasudha = 'Deep/Philosophical (Vasudha)',
  Suhani = 'Echo/Reflective (Suhani)',
  Kavya = 'Energetic/Motivating (Kavya)',
  Riya = 'Strict/Teacher (Riya)',
  Ishaan = 'Chill/Casual (Ishaan)', // Male style persona if needed, or just style
  Dev = 'Formal/Guide (Dev)',
  Zara = 'Witty/Humorous (Zara)'
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: 'PDF' | 'Note' | 'Book';
  url: string;
  author: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

// History Types
export interface SavedSession {
  id: string;
  userEmail: string; // Added to track ownership
  type: 'STRESS' | 'MEDICAL' | 'YOGA' | 'REFORM' | 'STUDY' | 'PRERNA';
  personaName: string;
  date: string; // ISO string
  preview: string;
  messages: { role: 'user' | 'model'; text: string; timestamp?: string }[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error' | 'ai';
}

export const ADMIN_EMAILS = [
  'aryanshukla9834@gmail.com',
  'basarabu05@gmail.com',
  'gohan00esports@gmail.com'
];