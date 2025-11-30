

import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../App';
import { Trophy, ArrowLeft, Loader2, CheckCircle, XCircle, HelpCircle, Calculator, Atom, Zap, FlaskConical, Dna, Globe, Lightbulb, BookOpen, Brain } from 'lucide-react';
import { askStudyAssistant } from '../../services/geminiService';
import BottomControlBar from '../Shared/BottomControlBar';

// --- GAME CONFIG TYPES ---

type GameCategory = 'MATH' | 'SCIENCE' | 'GK' | 'LOGIC' | 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY' | 'CHAPTER_TEST';

interface GameState {
  active: boolean;
  category: GameCategory | null;
  chapterTopic?: string;
  level: number;
  progress: number; // 0 to 5
  score: number;
  currentQuestion: AIQuestion | null;
  questionQueue: AIQuestion[]; // BUFFER QUEUE
  feedback: 'NONE' | 'CORRECT' | 'WRONG';
  loading: boolean;
  gameOver: boolean;
  sessionId: number; // Unique ID to track current game instance
}

interface AIQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  hint?: string;
}

const CATEGORIES = [
  { id: 'MATH', label: 'Math Master', icon: Calculator, color: 'text-blue-500', bg: 'bg-blue-50' },
  { id: 'SCIENCE', label: 'Science Explorer', icon: Atom, color: 'text-green-500', bg: 'bg-green-50' },
  { id: 'PHYSICS', label: 'Physics', icon: Zap, color: 'text-purple-500', bg: 'bg-purple-50' },
  { id: 'CHEMISTRY', label: 'Chemistry', icon: FlaskConical, color: 'text-pink-500', bg: 'bg-pink-50' },
  { id: 'BIOLOGY', label: 'Biology', icon: Dna, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { id: 'GK', label: 'General Knowledge', icon: Globe, color: 'text-orange-500', bg: 'bg-orange-50' },
  { id: 'LOGIC', label: 'Logical Reasoning', icon: Lightbulb, color: 'text-yellow-500', bg: 'bg-yellow-50' },
  { id: 'CHAPTER_TEST', label: 'Chapter Test', icon: BookOpen, color: 'text-gray-700', bg: 'bg-gray-100' },
];

const QuizGame = () => {
  const { updateXP, voiceGender, addNotification } = useAppContext();
  
  // State
  const [game, setGame] = useState<GameState>({
    active: false,
    category: null,
    level: 1,
    progress: 0,
    score: 0,
    currentQuestion: null,
    questionQueue: [],
    feedback: 'NONE',
    loading: false,
    gameOver: false,
    sessionId: 0
  });

  const [input, setInput] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  
  // --- Game Engine Logic ---

  const selectCategory = (cat: GameCategory) => {
      setGame(prev => ({ 
          ...prev, 
          category: cat, 
          chapterTopic: '',
          sessionId: Date.now() 
      }));
      if (cat !== 'CHAPTER_TEST') {
          startGame(cat);
      }
  };

  const startChapterTest = () => {
      if (!game.chapterTopic) return;
      startGame('CHAPTER_TEST', game.chapterTopic);
  };

  const generateQuestionData = async (cat: GameCategory, level: number, topic?: string): Promise<AIQuestion | null> => {
      let prompt = "";
      const baseInstruction = `Generate a unique, non-repeating multiple-choice question for a Class 6-12 student. Level ${level} difficulty. Return strictly valid JSON format: { "question": "...", "options": ["A", "B", "C"], "correctAnswer": "The Correct Option String", "hint": "A short helpful hint" }.`;

      switch (cat) {
          case 'MATH': prompt = `${baseInstruction} Subject: Mathematics. Topic: ${level === 1 ? 'Addition/Subtraction' : level === 2 ? 'Multiplication/Division' : level === 3 ? 'Algebra/Decimals' : level === 4 ? 'Linear Equations' : 'Olympiad Logic'}.`; break;
          case 'SCIENCE': prompt = `${baseInstruction} Subject: General Science.`; break;
          case 'PHYSICS': prompt = `${baseInstruction} Subject: Physics. Topic: ${level === 1 ? 'Motion' : level === 5 ? 'Advanced Reasoning' : 'General Physics'}.`; break;
          case 'CHEMISTRY': prompt = `${baseInstruction} Subject: Chemistry.`; break;
          case 'BIOLOGY': prompt = `${baseInstruction} Subject: Biology.`; break;
          case 'GK': prompt = `${baseInstruction} Subject: General Knowledge (India/World).`; break;
          case 'LOGIC': prompt = `${baseInstruction} Subject: Logical Reasoning/Patterns.`; break;
          case 'CHAPTER_TEST': prompt = `${baseInstruction} Subject: ${topic}.`; break;
      }

      try {
          // Use standard mode to get JSON quickly without thinking overhead for simple quiz gen
          const res = await askStudyAssistant(prompt, voiceGender, undefined, 'standard'); 
          let jsonStr = res.text.replace(/```json/g, '').replace(/```/g, '').trim();
          
          const firstBrace = jsonStr.indexOf('{');
          const lastBrace = jsonStr.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1) {
             jsonStr = jsonStr.substring(firstBrace, lastBrace + 1);
          }
          const data = JSON.parse(jsonStr);
          
          if (data && data.question && data.options && data.correctAnswer) {
              return data;
          }
      } catch(e) {
          console.error("Gen Error", e);
      }
      return null;
  };

  const startGame = async (cat: GameCategory, topic?: string) => {
      const newSessionId = Date.now();
      
      setGame({
          active: true, 
          category: cat, 
          chapterTopic: topic, 
          level: 1, 
          progress: 0, 
          score: 0, 
          gameOver: false,
          currentQuestion: null,
          questionQueue: [],
          feedback: 'NONE',
          loading: true, 
          sessionId: newSessionId
      });
      
      // Initial Fetch
      const q1 = await generateQuestionData(cat, 1, topic);
      
      if (q1) {
          setGame(prev => {
              if (prev.sessionId !== newSessionId) return prev;
              return { ...prev, currentQuestion: q1, loading: false };
          });
          
          // Pre-fetch 2 buffer questions in background
          bufferQuestions(cat, 1, newSessionId, topic, 2);
      } else {
          setGame(prev => ({ ...prev, loading: false })); 
      }
  };

  const bufferQuestions = async (cat: GameCategory, level: number, sessionId: number, topic: string | undefined, count: number) => {
      for (let i = 0; i < count; i++) {
          generateQuestionData(cat, level, topic).then(q => {
              if (q) {
                  setGame(prev => {
                      if (prev.sessionId !== sessionId) return prev;
                      return { ...prev, questionQueue: [...prev.questionQueue, q] };
                  });
              }
          });
      }
  };

  const handleAnswer = (selected: string) => {
      if (!game.currentQuestion || game.feedback !== 'NONE') return;

      const isCorrect = selected === game.currentQuestion.correctAnswer;

      if (isCorrect) {
          setGame(prev => ({ ...prev, feedback: 'CORRECT', score: prev.score + 10 }));
          updateXP(20);
          addNotification("Correct!", "+20 XP", "success");

          setTimeout(() => {
              setGame(prev => {
                  if (prev.feedback !== 'CORRECT') return prev; 
                  
                  const newProgress = prev.progress + 1;
                  let shouldLevelUp = false;

                  if (newProgress >= 5) {
                      if (prev.level >= 5) {
                          addNotification("Quiz Complete", `Final Score: ${prev.score}`, "success");
                          return { ...prev, gameOver: true };
                      }
                      shouldLevelUp = true;
                  }

                  if (shouldLevelUp) {
                      // Level Up: Clear queue and start fresh for new level
                      addNotification("Level Up!", `Moving to Level ${prev.level + 1}`, "info");
                      const nextLevel = prev.level + 1;
                      initNextLevel(prev.category!, nextLevel, prev.sessionId, prev.chapterTopic);
                      return { 
                          ...prev, 
                          level: nextLevel, 
                          progress: 0, 
                          currentQuestion: null, 
                          questionQueue: [], 
                          loading: true, 
                          feedback: 'NONE' 
                      };
                  } else {
                      // Normal Step
                      if (prev.questionQueue.length > 0) {
                          const nextQ = prev.questionQueue[0];
                          const remaining = prev.questionQueue.slice(1);
                          
                          // Replenish buffer (fetch 1 more)
                          bufferQuestions(prev.category!, prev.level, prev.sessionId, prev.chapterTopic, 1);

                          return { ...prev, currentQuestion: nextQ, questionQueue: remaining, feedback: 'NONE' };
                      } else {
                          // Buffer empty (should be rare)
                          bufferQuestions(prev.category!, prev.level, prev.sessionId, prev.chapterTopic, 1); // Trigger fetch
                          return { ...prev, currentQuestion: null, loading: true, feedback: 'NONE' };
                      }
                  }
              });
          }, 1500); // Wait 1.5s to show "Yay, correct!" before moving
      } else {
          setGame(prev => ({ ...prev, feedback: 'WRONG' }));
          addNotification("Wrong Answer", "Try the next one!", "error");
          setTimeout(() => setGame(prev => ({ ...prev, feedback: 'NONE' })), 1500);
      }
  };

  const initNextLevel = async (cat: GameCategory, level: number, sessionId: number, topic?: string) => {
      const q = await generateQuestionData(cat, level, topic);
      if (q) {
          setGame(prev => {
              if (prev.sessionId !== sessionId) return prev;
              return { ...prev, currentQuestion: q, loading: false };
          });
          bufferQuestions(cat, level, sessionId, topic, 2);
      }
  };

  // --- RENDER ---

  if (!game.active && !game.category) {
      return (
          <div className="h-full flex flex-col items-center p-4 animate-[fadeIn_0.5s]">
              <div className="text-center mb-8">
                 <h1 className="text-4xl md:text-5xl font-bold font-rajdhani text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-green-600 mb-2">Quiz Master</h1>
                 <p className="text-gray-500 font-medium">Select a subject to master (Class 6 - 12)</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl">
                  {CATEGORIES.map((cat) => (
                      <button 
                        key={cat.id}
                        onClick={() => selectCategory(cat.id as GameCategory)}
                        className={`p-6 rounded-2xl ${cat.bg} border-2 border-transparent hover:border-orange-400 hover:shadow-lg transition-all flex flex-col items-center gap-3 group`}
                      >
                          <div className={`p-4 rounded-full bg-white shadow-sm group-hover:scale-110 transition-transform ${cat.color}`}>
                              <cat.icon size={32} />
                          </div>
                          <span className="font-bold text-gray-700">{cat.label}</span>
                      </button>
                  ))}
              </div>
          </div>
      );
  }

  if (!game.active && game.category === 'CHAPTER_TEST') {
      return (
          <div className="h-full flex flex-col items-center justify-center p-4 animate-[fadeIn_0.5s]">
              <div className="glass-panel-light p-10 rounded-3xl max-w-lg w-full text-center">
                  <BookOpen size={48} className="mx-auto text-orange-500 mb-4" />
                  <h2 className="text-3xl font-bold font-rajdhani mb-2">Chapter Test</h2>
                  <p className="text-gray-500 mb-6">Enter any topic or chapter name (e.g. "Thermodynamics")</p>
                  
                  <input 
                    value={game.chapterTopic || ''}
                    onChange={(e) => setGame({...game, chapterTopic: e.target.value})}
                    placeholder="Type chapter name..."
                    className="w-full p-4 rounded-xl border border-gray-300 mb-6 focus:border-orange-500 outline-none"
                  />
                  
                  <div className="flex gap-4">
                      <button onClick={() => { setGame({...game, category: null}); }} className="flex-1 py-3 rounded-xl bg-gray-200 font-bold text-gray-600">Back</button>
                      <button onClick={startChapterTest} className="flex-1 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600">Start Test</button>
                  </div>
              </div>
          </div>
      );
  }

  if (game.gameOver) {
      return (
          <div className="h-full flex items-center justify-center animate-[zoomIn_0.5s]">
              <div className="glass-panel-light p-12 rounded-[3rem] text-center max-w-lg bg-white/90 border-4 border-yellow-300 relative overflow-hidden shadow-2xl">
                  <div className="absolute inset-0 bg-yellow-50"></div>
                  <div className="relative z-10">
                      <Trophy size={100} className="mx-auto text-yellow-500 drop-shadow-lg mb-6 animate-bounce" />
                      <h2 className="text-4xl font-bold mb-4 font-rajdhani text-orange-600">QUIZ MASTER!</h2>
                      <p className="text-xl text-gray-600 mb-8">You completed all 5 levels!</p>
                      <div className="text-3xl font-bold text-green-600 mb-8">Score: {game.score}</div>
                      <button onClick={() => { setGame({...game, active: false, category: null}); }} className="bg-orange-500 text-white px-10 py-4 rounded-full font-bold text-xl hover:bg-orange-600 shadow-lg">
                          Main Menu
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col p-4 relative text-gray-800">
        
        <div className="flex items-center justify-between mb-6">
            <button onClick={() => { setGame({...game, active: false, category: null}); }} className="p-2 rounded-lg hover:bg-gray-100"><ArrowLeft /></button>
            <div className="flex items-center gap-4">
                <div className="bg-white/80 px-4 py-2 rounded-full border border-gray-200 shadow-sm flex items-center gap-2">
                    <Trophy size={16} className="text-yellow-500" /> <span className="font-bold">{game.score}</span>
                </div>
                <div className="bg-white/80 px-4 py-2 rounded-full border border-gray-200 shadow-sm flex items-center gap-2">
                    <Brain size={16} className="text-purple-500" /> <span className="font-bold">Lvl {game.level}</span>
                </div>
            </div>
        </div>

        <div className="w-full bg-gray-200 h-2 rounded-full mb-8 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-500 to-green-500 transition-all duration-500" style={{width: `${(game.progress / 5) * 100}%`}}></div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center">
            {game.loading || !game.currentQuestion ? (
                <div className="text-center">
                    <Loader2 size={48} className="animate-spin text-orange-500 mx-auto mb-4" />
                    <p className="text-gray-500 font-bold animate-pulse">Generating next question...</p>
                </div>
            ) : (
                <div className={`glass-panel-ultra p-8 md:p-12 rounded-[2.5rem] w-full relative transition-all ${game.feedback === 'WRONG' ? 'animate-[shake_0.5s] border-red-400' : 'border-white'}`}>
                    
                    <div className="mb-8">
                        <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4 inline-block">
                             {game.category === 'CHAPTER_TEST' ? game.chapterTopic : game.category} • LEVEL {game.level}
                        </span>
                        <h2 className="text-2xl md:text-3xl font-bold font-rajdhani leading-snug">{game.currentQuestion.question}</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {game.currentQuestion.options.map((opt, i) => (
                            <button
                                key={i}
                                onClick={() => handleAnswer(opt)}
                                className="p-4 rounded-xl bg-white border-2 border-gray-100 hover:border-orange-400 hover:bg-orange-50 transition-all text-left font-medium text-lg flex items-center gap-3 group"
                            >
                                <span className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-sm font-bold group-hover:bg-orange-500 group-hover:text-white transition-colors">
                                    {String.fromCharCode(65 + i)}
                                </span>
                                {opt}
                            </button>
                        ))}
                    </div>

                    <button 
                        onClick={() => setHintVisible(true)} 
                        className="mt-6 text-sm text-purple-500 font-bold flex items-center gap-2 hover:underline"
                    >
                        <HelpCircle size={16} /> Need a Hint?
                    </button>
                    
                    {hintVisible && game.currentQuestion.hint && (
                        <div className="mt-4 p-4 bg-purple-50 rounded-xl border border-purple-100 text-purple-700 text-sm animate-[fadeIn_0.5s]">
                            💡 <b>Hint:</b> {game.currentQuestion.hint}
                        </div>
                    )}

                    {game.feedback !== 'NONE' && (
                        <div className={`absolute inset-0 z-20 flex items-center justify-center backdrop-blur-md rounded-[2.5rem] ${game.feedback === 'CORRECT' ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                            <div className="bg-white p-6 rounded-3xl shadow-2xl transform scale-125 flex flex-col items-center animate-[bounce_0.5s]">
                                {game.feedback === 'CORRECT' ? <CheckCircle size={60} className="text-green-500 mb-2"/> : <XCircle size={60} className="text-red-500 mb-2"/>}
                                <h3 className={`text-2xl font-bold font-rajdhani text-center ${game.feedback === 'CORRECT' ? 'text-green-600' : 'text-red-600'}`}>
                                    {game.feedback === 'CORRECT' ? 'Yay, correct!\nNext question.' : 'Oops, try again.'}
                                </h3>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>

        <BottomControlBar 
           value={input} 
           onChange={setInput} 
           onSend={() => {}} 
           onSpeakerClick={() => {}} 
           isSpeaking={false}
           isLoading={game.loading}
           placeholder="Chat disabled during quiz..."
        />
    </div>
  );
};

export default QuizGame;