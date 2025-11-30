

import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../../App';
import { Calendar, Clock, TrendingUp, Activity, Sparkles, Zap, BellOff, Moon, StopCircle, Mic, Plus, Trash2, CheckCircle2, Circle, BrainCircuit, GraduationCap, HeartHandshake } from 'lucide-react';
import { generateSpeech, createAudioBufferFromPCM } from '../../services/geminiService';
import { useNavigate } from 'react-router-dom';

interface Task {
    id: number;
    text: string;
    completed: boolean;
}

const Dashboard = () => {
  const { user, dailyQuote, updateStats, addNotification } = useAppContext();
  const navigate = useNavigate();
  
  // Focus Mode State
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Task List State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');

  // Load tasks from local storage
  useEffect(() => {
      const savedTasks = localStorage.getItem('pm_user_tasks');
      if (savedTasks) {
          try { setTasks(JSON.parse(savedTasks)); } catch(e) {}
      }
      
      // Daily Goal Check on Mount
      if (user?.stats.focusMinutes === 0) {
          const timer = setTimeout(() => {
             addNotification("Daily Goal", "Let's aim for 30 minutes of focus today!", "info");
          }, 2000);
          return () => clearTimeout(timer);
      }
  }, []);

  // Save tasks
  useEffect(() => {
      localStorage.setItem('pm_user_tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Clock Timer Logic (Real-time tracking with Progress Alerts)
  useEffect(() => {
    if (isFocusMode) {
        timerRef.current = setInterval(() => {
            setFocusSeconds(prev => {
                const newVal = prev + 1;
                // Smart Progress Alert: Notify every 5 minutes
                if (newVal > 0 && newVal % 300 === 0) {
                    addNotification(
                        "Focus Progress", 
                        `${Math.floor(newVal / 60)} minutes of pure focus! Keep going.`, 
                        "success"
                    );
                }
                return newVal;
            });
        }, 1000);
        addNotification("Focus Mode On", "Distractions silenced. Good luck!", "info");
    } else {
        if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isFocusMode]);
  
  // Smart Reminder for pending tasks (Enhanced)
  useEffect(() => {
      if (tasks.filter(t => !t.completed).length > 2) {
          const timeout = setTimeout(() => {
             addNotification("Pending Tasks", "You have several unfinished tasks in your queue.", "warning");
          }, 8000); // Delayed slightly to avoid spamming with initial greetings
          return () => clearTimeout(timeout);
      }
  }, [tasks.length]); 

  const toggleFocusSession = () => {
      if (isFocusMode) {
          // Stop Session: Save time to global stats
          // Convert seconds to minutes (minimum 1 minute to count)
          const mins = Math.floor(focusSeconds / 60);
          if (mins > 0) {
              updateStats(mins, 0, 0);
              addNotification("Session Complete", `You focused for ${mins} minutes. Great job!`, "success");
          } else {
              addNotification("Session Stopped", "Focus session was too short to record.", "info");
          }
          setFocusSeconds(0);
          setIsFocusMode(false);
      } else {
          // Start Session
          setFocusSeconds(0);
          setIsFocusMode(true);
      }
  };

  const addTask = () => {
      if (!newTask.trim()) return;
      const t: Task = { id: Date.now(), text: newTask, completed: false };
      setTasks([...tasks, t]);
      setNewTask('');
      updateStats(0, 0, 1); // Add to total tasks
      addNotification("Task Added", "Successfully added to your list.", "success");
  };

  const toggleTask = (id: number) => {
      const updated = tasks.map(t => {
          if (t.id === id) {
              if (!t.completed) {
                  updateStats(0, 1, 0); // Increment completed count
                  addNotification("Task Completed", "Well done! +XP", "success");
              }
              else updateStats(0, -1, 0); // Decrement if unchecked
              return { ...t, completed: !t.completed };
          }
          return t;
      });
      setTasks(updated);
  };

  const deleteTask = (id: number) => {
      const task = tasks.find(t => t.id === id);
      if (task) {
          updateStats(0, task.completed ? -1 : 0, -1); // Adjust stats
          setTasks(tasks.filter(t => t.id !== id));
      }
  };

  // Stats Calculations
  const totalFocusMinutes = user?.stats?.focusMinutes || 0;
  const hours = Math.floor(totalFocusMinutes / 60);
  const minutes = totalFocusMinutes % 60;
  const focusTimeString = `${hours}h ${minutes}m`;

  const tasksCompleted = user?.stats?.tasksCompleted || 0;
  const tasksTotal = user?.stats?.tasksTotal || 1; // avoid divide by zero
  const completionRate = Math.round((tasksCompleted / (tasksTotal || 1)) * 100);

  // Clock Hand Calculations for Visual
  const time = new Date();
  const secondsStyle = { transform: `rotate(${time.getSeconds() * 6}deg)` };
  const minutesStyle = { transform: `rotate(${time.getMinutes() * 6}deg)` };
  const hoursStyle = { transform: `rotate(${(time.getHours() * 30) + (time.getMinutes() / 2)}deg)` };

  // Timer Display
  const formatTimer = (secs: number) => {
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
  };

  return (
    <div className="space-y-8 animate-[fadeIn_0.5s_ease-out] relative pb-32 md:pb-10">
      {/* Ambient Particles */}
      <div className="particle-container">
          <div className="particle bg-orange-500" style={{width: '200px', height: '200px', top: '10%', left: '10%', animationDelay: '0s', opacity: 0.1}}></div>
          <div className="particle bg-green-500" style={{width: '150px', height: '150px', bottom: '20%', right: '10%', animationDelay: '2s', opacity: 0.1}}></div>
      </div>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 relative z-10">
         <div>
           <div className="flex items-center gap-2 mb-2">
             <span className={`h-2 w-2 rounded-full ${isFocusMode ? 'bg-orange-500' : 'bg-green-500'} animate-[pulse_2s_infinite]`}></span>
             <span className={`text-xs uppercase tracking-[0.2em] font-bold ${isFocusMode ? 'text-orange-600' : 'text-green-600'}`}>
                {isFocusMode ? 'FOCUS SESSION ACTIVE' : 'SYSTEM ONLINE'}
             </span>
           </div>
           <h1 className="text-4xl md:text-6xl font-bold text-gray-800 font-rajdhani tracking-tight drop-shadow-sm">
             Hello, <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-orange-400 to-green-600 animate-gradient-x">{user?.name}</span>
           </h1>
           <p className="text-gray-500 mt-2 text-lg font-light tracking-wide">Ready to achieve your goals?</p>
         </div>
      </header>

      {/* Hero Quote Card */}
      <div className="glass-panel-ultra p-8 rounded-[2rem] border-l-4 border-orange-500 relative overflow-hidden group transition-all duration-700 bg-white/60">
         <div className="absolute right-0 top-0 opacity-10 group-hover:opacity-20 transition-opacity duration-700 transform group-hover:scale-110">
            <Sparkles size={160} className="text-orange-400" />
         </div>
         <div className="relative z-10">
            <h3 className="text-sm font-rajdhani font-bold text-orange-500 mb-4 flex items-center gap-2 tracking-[0.2em] uppercase">
                <Activity size={16} className="animate-spin-slow"/> Daily Inspiration
            </h3>
            <p className="text-2xl md:text-3xl italic text-gray-800 leading-relaxed font-light font-display drop-shadow-sm">"{dailyQuote}"</p>
         </div>
      </div>

      {/* PathMentor AI Section - ENHANCED VISIBILITY */}
      <div className="glass-panel-ultra p-10 rounded-[2.5rem] border-2 border-orange-200/50 relative overflow-hidden group shadow-[0_10px_40px_rgba(255,153,51,0.1)]">
         {/* Background Effects */}
         <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-orange-500/10 via-pink-500/10 to-green-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse"></div>
         
         <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="flex items-center gap-8">
                <div className="relative">
                   <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-pink-500 blur-xl opacity-30 animate-pulse"></div>
                   <div className="w-24 h-24 rounded-3xl bg-white border border-white/50 shadow-2xl flex items-center justify-center relative z-10">
                       <BrainCircuit size={48} className="text-transparent bg-clip-text bg-gradient-to-br from-orange-600 to-pink-600" />
                   </div>
                   {/* Online Dot */}
                   <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 border-4 border-white rounded-full z-20 animate-bounce shadow-lg"></div>
                </div>
                
                <div className="text-center md:text-left">
                   <h2 className="text-4xl font-bold font-rajdhani text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-700 tracking-wide mb-2">PathMentor AI</h2>
                   <p className="text-gray-600 text-lg max-w-lg leading-relaxed font-light">
                       Hey <b>{user?.name}</b>! I'm Prerna, your best friend. 
                       <br/><span className="text-sm opacity-80">I'm here to listen, laugh, and help you through everything. Let's talk!</span>
                   </p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                <button 
                  onClick={() => navigate('/prerna')}
                  className="px-8 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-pink-600 text-white font-bold hover:shadow-xl hover:shadow-pink-500/30 transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1"
                >
                   <HeartHandshake size={24} className="animate-heartbeat" /> 
                   <span className="text-lg">Call Prerna</span>
                </button>
                <button 
                  onClick={() => navigate('/study')}
                  className="px-8 py-4 rounded-2xl bg-white border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 hover:border-blue-300 transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1 shadow-sm"
                >
                   <GraduationCap size={24} className="text-blue-500" /> 
                   <span className="text-lg">Study Mode</span>
                </button>
            </div>
         </div>
      </div>

      {/* Stats Grid - Real-time Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         
         {/* Real Progress */}
         <div className="glass-panel-ultra p-8 rounded-[2rem] hover:bg-white/90 transition-all duration-500 border border-white/60 relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-700"></div>
            <div className="flex items-center justify-between mb-8 relative z-10">
               <h3 className="font-bold text-xl font-rajdhani text-gray-800 tracking-wide">Real-time Stats</h3>
               <div className="p-2 bg-green-50 rounded-xl border border-green-100 shadow-sm">
                   <TrendingUp className="text-green-500" size={20} />
               </div>
            </div>
            <div className="space-y-8 relative z-10">
               <div className="group/bar">
                  <div className="flex justify-between text-sm mb-3 text-gray-500">
                     <span className="font-medium tracking-wide">Total Focus Time</span>
                     <span className="font-mono text-orange-500">{focusTimeString}</span>
                  </div>
                  {/* Assuming 20 hours is a good weekly target for visual bar */}
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                     <div className="h-full bg-gradient-to-r from-green-600 to-green-400 shadow-[0_0_10px_rgba(74,222,128,0.5)]" style={{ width: `${Math.min((totalFocusMinutes / 1200) * 100, 100)}%` }}></div>
                  </div>
               </div>
               <div className="group/bar">
                  <div className="flex justify-between text-sm mb-3 text-gray-500">
                     <span className="font-medium tracking-wide">Task Completion</span>
                     <span className="font-mono text-orange-500">{completionRate}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                     <div className="h-full bg-gradient-to-r from-orange-600 to-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.5)]" style={{ width: `${Math.min(completionRate, 100)}%` }}></div>
                  </div>
               </div>
            </div>
         </div>

         {/* My Tasks (To-Do) - Fully Interactive */}
         <div className="glass-panel-ultra p-8 rounded-[2rem] lg:col-span-2 hover:bg-white/90 transition-all duration-500 border border-white/60 relative group overflow-hidden flex flex-col">
             <div className="flex items-center justify-between mb-6 relative z-10">
               <h3 className="font-bold text-xl font-rajdhani text-gray-800 tracking-wide">My Active Tasks</h3>
               <div className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-400 hover:text-gray-800"><Clock size={20}/></div>
            </div>
            
            {/* Task Input */}
            <div className="flex gap-2 mb-4 relative z-10">
                <input 
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTask()}
                    placeholder="Add a new task..."
                    className="flex-1 px-4 py-2 rounded-xl bg-white border border-gray-200 focus:border-orange-500 outline-none text-sm"
                />
                <button onClick={addTask} className="p-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition shadow">
                    <Plus size={20} />
                </button>
            </div>

            {/* Task List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar max-h-40 relative z-10">
               {tasks.length === 0 ? (
                   <p className="text-center text-gray-400 text-sm py-4 italic">No tasks yet. Add one to start tracking!</p>
               ) : (
                   tasks.map((t) => (
                       <div key={t.id} className={`p-4 rounded-2xl flex items-center justify-between transition-all duration-300 ${t.completed ? 'bg-green-50 border border-green-100' : 'bg-white border border-gray-100'}`}>
                          <div className="flex items-center gap-3 overflow-hidden">
                              <button onClick={() => toggleTask(t.id)} className={`shrink-0 ${t.completed ? 'text-green-500' : 'text-gray-300 hover:text-orange-500'}`}>
                                  {t.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                              </button>
                              <span className={`text-sm font-medium truncate ${t.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>{t.text}</span>
                          </div>
                          <button onClick={() => deleteTask(t.id)} className="text-gray-400 hover:text-red-500 p-1">
                              <Trash2 size={16} />
                          </button>
                       </div>
                   ))
               )}
            </div>
         </div>
      </div>
      
      {/* Focus Mode Section - Real Timer */}
      <div className={`glass-panel-ultra p-10 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8 border-t border-white/50 relative overflow-hidden group transition-all duration-500 ${isFocusMode ? 'bg-black/5 shadow-[inset_0_0_50px_rgba(0,0,0,0.05)]' : 'bg-white/80'}`}>
           <div className={`absolute inset-0 bg-gradient-to-r ${isFocusMode ? 'from-orange-500/10 via-transparent to-green-500/10' : 'from-orange-50 via-transparent to-green-50'} opacity-60 transition-opacity`}></div>
           
           <div className="flex items-center gap-6 relative z-10 flex-1">
              {!isFocusMode ? (
                <>
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center relative shadow-lg border border-orange-100">
                      <Zap className="text-orange-500 drop-shadow-sm" size={36} />
                  </div>
                  <div>
                      <h3 className="text-2xl font-bold text-gray-800 font-rajdhani tracking-wide">Deep Focus Mode</h3>
                      <p className="text-gray-500 text-sm mt-1 font-light">Start the timer to track your study hours.</p>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-8 w-full animate-[fadeIn_0.5s]">
                    {/* Analog Clock Visual */}
                    <div className="relative w-28 h-28 rounded-full border-4 border-white/80 bg-white/40 shadow-inner flex items-center justify-center backdrop-blur-md hidden md:flex">
                        <div className="absolute top-[20%] left-[calc(50%-1.5px)] w-[3px] h-[30%] bg-gray-800 rounded-full origin-bottom transition-transform duration-1000 z-10" style={hoursStyle}></div>
                        <div className="absolute top-[10%] left-[calc(50%-1px)] w-[2px] h-[40%] bg-gray-600 rounded-full origin-bottom transition-transform duration-1000 z-10" style={minutesStyle}></div>
                        <div className="absolute top-[5%] left-[calc(50%-0.5px)] w-[1px] h-[45%] bg-orange-500 rounded-full origin-bottom transition-transform duration-100 z-20" style={secondsStyle}></div>
                        <div className="w-2 h-2 bg-orange-600 rounded-full z-30 shadow-sm"></div>
                    </div>
                    
                    <div className="flex-1 text-center md:text-left">
                        <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                             <Moon className="text-indigo-500 fill-indigo-100" size={24} />
                             <h3 className="text-3xl font-bold text-gray-800 font-mono tracking-widest">{formatTimer(focusSeconds)}</h3>
                        </div>
                        <div className="flex items-center justify-center md:justify-start gap-2 text-orange-600 bg-orange-50 px-3 py-1 rounded-full w-fit mx-auto md:mx-0 border border-orange-100">
                             <BellOff size={14} />
                             <p className="text-xs font-bold tracking-widest uppercase">Notifications Silenced</p>
                        </div>
                    </div>
                </div>
              )}
           </div>

           <button 
              onClick={toggleFocusSession}
              className={`px-8 py-4 rounded-full font-bold shadow-lg transition-all transform hover:-translate-y-1 relative z-10 tracking-widest text-sm uppercase flex items-center gap-2 ${isFocusMode ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/30' : 'bg-gradient-to-r from-orange-500 to-orange-400 text-white hover:shadow-orange-500/30'}`}
           >
               {isFocusMode ? <><StopCircle size={18}/> Stop Session</> : 'Start Timer'}
           </button>
      </div>

      {/* CENTRAL PRERNA BUTTON (Desktop) */}
      <div className="flex justify-center mt-10 hidden md:flex">
          <button 
            onClick={() => navigate('/prerna')}
            className="group relative w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 via-purple-600 to-orange-500 shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 animate-pulse"
          >
              <div className="absolute inset-0 rounded-full bg-white opacity-20 blur-md group-hover:opacity-30 transition-opacity"></div>
              <div className="absolute inset-[-4px] rounded-full border border-white/30 opacity-50 animate-ping"></div>
              <Mic size={32} className="text-white drop-shadow-md z-10" />
              <span className="absolute -bottom-8 font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-pink-500 text-sm tracking-widest">PRERNA</span>
          </button>
      </div>

      {/* MOBILE FLOATING PRERNA BUTTON */}
      <button 
        onClick={() => navigate('/prerna')}
        className="md:hidden fixed bottom-20 left-1/2 transform -translate-x-1/2 z-50 w-16 h-16 rounded-full bg-gradient-to-tr from-orange-500 to-pink-600 shadow-[0_10px_30px_rgba(236,72,153,0.4)] flex items-center justify-center border-4 border-white/80 active:scale-95 transition-all animate-bounce"
      >
          <Mic size={24} className="text-white" />
      </button>

    </div>
  );
};

export default Dashboard;
