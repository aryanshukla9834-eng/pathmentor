

import React, { useState, useEffect, createContext, useContext } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { User, VoiceGender, ADMIN_EMAILS, AppNotification } from './types';
import { getDailyQuote } from './services/geminiService';
import { 
  LayoutDashboard, 
  BrainCircuit, 
  HeartHandshake, 
  Flower2, 
  GraduationCap, 
  Store, 
  LogOut, 
  Trophy, 
  Gamepad2,
  Sparkles,
  Mic,
  Stethoscope,
  Scale,
  HeartPulse,
  History,
  UserCircle,
  Menu,
  X,
  Home,
  CheckCircle2,
  AlertCircle,
  Info
} from 'lucide-react';

// Components
import Login from './components/Auth/Login';
import Dashboard from './components/Dashboard/Dashboard';
import PrernaChat from './components/Modules/PrernaChat';
import SmartStudy from './components/Modules/SmartStudy';
import Marketplace from './components/Modules/Marketplace';
import QuizGame from './components/Modules/QuizGame';
import PersonaSection from './components/Modules/PersonaSection';
import HistoryPage from './components/Modules/History';
import Profile from './components/Modules/Profile';

// Context
interface AppContextType {
  user: User | null;
  setUser: (u: User | null) => void;
  updateXP: (amount: number) => void;
  updateStats: (focusDelta: number, tasksCompletedDelta: number, tasksTotalDelta: number) => void;
  dailyQuote: string;
  showBirthday: boolean;
  voiceGender: VoiceGender;
  setVoiceGender: (g: VoiceGender) => void;
  logout: () => void;
  addNotification: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error' | 'ai') => void;
}

const AppContext = createContext<AppContextType>({} as AppContextType);
export const useAppContext = () => useContext(AppContext);

// Helper to switch background based on route
const BackgroundManager = () => {
    const location = useLocation();
    let bgClass = 'bg-dashboard-premium'; 

    if (location.pathname === '/stress') bgClass = 'bg-stress-premium';
    else if (location.pathname === '/medical') bgClass = 'bg-medical-premium';
    else if (location.pathname === '/yoga') bgClass = 'bg-yoga-premium';
    else if (location.pathname === '/reform') bgClass = 'bg-reform-premium';
    else if (location.pathname === '/study') bgClass = 'bg-study-premium';
    else if (location.pathname === '/prerna') bgClass = 'bg-prerna-premium';
    else if (location.pathname === '/profile') bgClass = 'bg-study-premium';
    
    return <div className={`bg-fixed-layer ${bgClass}`}></div>;
};

const Layout = ({ children }: { children?: React.ReactNode }) => {
  const { user, logout, voiceGender } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!user) return <>{children}</>;
  
  const navItems = [
    { icon: LayoutDashboard, label: 'Home', path: '/' },
    { icon: HeartPulse, label: 'Stress', path: '/stress' },
    { icon: Stethoscope, label: 'Medical', path: '/medical' },
    { icon: Flower2, label: 'Yoga', path: '/yoga' },
    { icon: Scale, label: 'Reform', path: '/reform' },
    { icon: Sparkles, label: 'Prerna', path: '/prerna' }, 
    { icon: GraduationCap, label: 'Study', path: '/study' },
    { icon: Store, label: 'Shop', path: '/market' },
    { icon: Gamepad2, label: 'Play', path: '/games' },
    { icon: History, label: 'History', path: '/history' },
    { icon: UserCircle, label: 'Profile', path: '/profile' },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden flex-col md:flex-row text-gray-800">
      
      <BackgroundManager />
      
      {/* Watermark */}
      <div className="pm-watermark opacity-20 mix-blend-overlay text-gray-800">PM</div>

      {/* MOBILE HEADER (Top Left Hamburger) */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-16 px-4 flex items-center justify-between glass-panel-ultra bg-white/90 border-b border-white/50">
          <button 
            onClick={() => setIsMobileMenuOpen(true)} 
            className="p-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
              <Menu size={24} />
          </button>
          <span className="font-rajdhani font-bold text-xl text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-green-600 tracking-wider">
              PATH MENTOR
          </span>
          <div className="w-10"></div> {/* Spacer for centering */}
      </div>

      {/* MOBILE SIDEBAR DRAWER (All Features) */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-[60] flex md:hidden">
              {/* Backdrop */}
              <div 
                className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity" 
                onClick={() => setIsMobileMenuOpen(false)}
              ></div>
              
              {/* Drawer Content */}
              <nav className="relative w-72 h-full bg-white/95 backdrop-blur-2xl shadow-2xl flex flex-col p-6 animate-slide-in-left border-r border-orange-100">
                  <div className="flex justify-between items-center mb-8">
                      <h2 className="text-2xl font-bold font-rajdhani text-orange-600 tracking-wide">MENU</h2>
                      <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 bg-gray-100 rounded-full text-gray-600 hover:bg-gray-200">
                          <X size={20} />
                      </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
                      {navItems.map((item) => (
                          <button
                              key={item.path}
                              onClick={() => { navigate(item.path); setIsMobileMenuOpen(false); }}
                              className={`flex items-center w-full p-3 rounded-xl transition-all duration-300 ${
                                  location.pathname === item.path 
                                  ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' 
                                  : 'text-gray-600 hover:bg-gray-50'
                              }`}
                          >
                              <item.icon size={18} className={location.pathname === item.path ? "text-orange-500" : "text-gray-400"} />
                              <span className="ml-4 text-sm font-medium">{item.label}</span>
                          </button>
                      ))}
                  </div>

                  <div className="pt-4 mt-4 border-t border-gray-200">
                      <button onClick={() => { logout(); setIsMobileMenuOpen(false); }} className="flex items-center justify-center w-full p-3 text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition font-bold text-sm">
                          <LogOut size={18} />
                          <span className="ml-2">Sign Out</span>
                      </button>
                  </div>
              </nav>
          </div>
      )}

      {/* DESKTOP SIDEBAR (Existing) */}
      <nav className="hidden md:flex w-20 lg:w-64 h-full flex-col justify-between py-6 z-20 relative border-r glass-panel-ultra border-white/50 shadow-xl">
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-orange-400 via-white to-green-500 opacity-60 blur-[2px]"></div>
        
        <div className="flex flex-col items-center w-full relative z-10">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-green-600 mb-10 hidden lg:block font-rajdhani tracking-wider drop-shadow-sm">
            PATH MENTOR
          </h1>
          <h1 className="text-2xl font-bold text-orange-600 mb-10 lg:hidden font-rajdhani">PM</h1>
          
          <div className="space-y-2 w-full px-3 overflow-y-auto max-h-[60vh] custom-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center w-full p-3 rounded-xl transition-all duration-300 group neon-border-glow ${
                  location.pathname === item.path 
                    ? 'bg-gradient-to-r from-orange-500/10 to-green-500/10 text-gray-900 shadow-md border border-white/60'
                    : 'hover:bg-black/5 text-gray-500 hover:text-gray-900 hover:translate-x-1'
                }`}
              >
                <div className={`relative p-1 ${location.pathname === item.path ? 'text-orange-500' : 'group-hover:text-green-600'}`}>
                    <item.icon className="w-5 h-5" />
                </div>
                <span className="ml-4 hidden lg:block font-medium text-sm tracking-wide">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 w-full space-y-4 relative z-10">
           <div className="p-4 rounded-xl flex flex-col items-center border bg-white/40 border-white/60 shadow-inner">
              <Trophy className="text-yellow-500 w-6 h-6 mb-2 drop-shadow" />
              <span className="text-xs font-rajdhani font-bold tracking-widest text-gray-600">LEVEL {user.level}</span>
              <div className="w-full bg-gray-200 h-1.5 mt-2 rounded-full overflow-hidden">
                 <div className="bg-gradient-to-r from-orange-500 to-green-500 h-full shadow-[0_0_8px_rgba(255,153,51,0.6)]" style={{width: `${(user.xp % 1000) / 10}%`}}></div>
              </div>
           </div>
           <button onClick={logout} className="flex items-center justify-center w-full p-2 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition font-medium">
             <LogOut size={20} />
             <span className="ml-2 hidden lg:block">Sign Out</span>
           </button>
        </div>
      </nav>

      {/* MOBILE BOTTOM NAVIGATION (Home & Study Only + Profile) */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-16 z-50 flex justify-around items-center px-6 backdrop-blur-xl border-t bg-white/90 border-black/5 text-gray-500 shadow-[0_-5px_20px_rgba(0,0,0,0.05)]">
         {/* Home Button */}
         <button 
            onClick={() => navigate('/')}
            className={`flex flex-col items-center justify-center w-16 h-full transition-all ${
                location.pathname === '/' ? 'text-orange-600 border-t-2 border-orange-500' : ''
            }`}
         >
            <Home size={20} className={location.pathname === '/' ? "fill-orange-100" : ""} />
            <span className="text-[10px] mt-1 font-bold">Home</span>
         </button>

         {/* Study Button */}
         <button 
            onClick={() => navigate('/study')}
            className={`flex flex-col items-center justify-center w-16 h-full transition-all ${
                location.pathname === '/study' ? 'text-blue-600 border-t-2 border-blue-500' : ''
            }`}
         >
            <GraduationCap size={20} className={location.pathname === '/study' ? "fill-blue-100" : ""} />
            <span className="text-[10px] mt-1 font-bold">Study</span>
         </button>

         {/* Profile Button */}
         <button 
            onClick={() => navigate('/profile')}
            className={`flex flex-col items-center justify-center w-16 h-full transition-all ${
                location.pathname === '/profile' ? 'text-green-600 border-t-2 border-green-500' : ''
            }`}
         >
            <UserCircle size={20} className={location.pathname === '/profile' ? "fill-green-100" : ""} />
            <span className="text-[10px] mt-1 font-bold">Profile</span>
         </button>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-y-auto pt-20 pb-20 md:pt-4 md:pb-4 p-4 lg:p-8 relative z-0 scroll-smooth">
         <div className="max-w-7xl mx-auto h-full">
           {children}
         </div>
      </main>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [dailyQuote, setDailyQuote] = useState("Loading inspiration...");
  const [showBirthday, setShowBirthday] = useState(false);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>('Female');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    const savedUser = localStorage.getItem('pm_user_session');
    if (savedUser) {
        try {
            const parsedUser = JSON.parse(savedUser);
            // Ensure stats exist even for legacy sessions
            if (!parsedUser.stats) parsedUser.stats = { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 };
            setUser(parsedUser);
        } catch (e) {
            console.error("Failed to parse session", e);
        }
    }
    const savedVoice = localStorage.getItem('pm_voice_preference');
    if (savedVoice === 'Male' || savedVoice === 'Female') {
        setVoiceGender(savedVoice);
    }

    getDailyQuote().then(setDailyQuote);
  }, []);

  const handleSetUser = (u: User | null) => {
      setUser(u);
      if (u) {
          localStorage.setItem('pm_user_session', JSON.stringify(u));
          setTimeout(() => addNotification('Welcome Back!', `Ready to learn, ${u.name}?`, 'ai'), 2000);
      } else {
          localStorage.removeItem('pm_user_session');
      }
  };
  
  const handleSetVoice = (g: VoiceGender) => {
      setVoiceGender(g);
      localStorage.setItem('pm_voice_preference', g);
  };

  const logout = () => {
      setUser(null);
      localStorage.removeItem('pm_user_session');
      setNotifications([]);
  }

  useEffect(() => {
    if (user && user.dob) {
        const today = new Date();
        const dob = new Date(user.dob);
        if (today.getDate() === dob.getDate() && today.getMonth() === dob.getMonth()) {
            setShowBirthday(true);
            setTimeout(() => setShowBirthday(false), 10000); 
            addNotification("Happy Birthday!", "Wishing you a wonderful day!", "success");
        }
    }
  }, [user]);

  const updateXP = (amount: number) => {
    if (!user) return;
    const newXP = user.xp + amount;
    const newLevel = Math.floor(newXP / 1000) + 1;
    const updatedUser = { ...user, xp: newXP, level: newLevel };
    setUser(updatedUser);
    localStorage.setItem('pm_user_session', JSON.stringify(updatedUser)); 
    if (newLevel > user.level) {
        addNotification("Level Up!", `You reached Level ${newLevel}!`, "success");
    }
  };

  // Helper to update real-time stats
  const updateStats = (focusDelta: number, tasksCompletedDelta: number, tasksTotalDelta: number) => {
      if (!user) return;
      const currentStats = user.stats || { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 };
      
      const newStats = {
          focusMinutes: currentStats.focusMinutes + focusDelta,
          tasksCompleted: currentStats.tasksCompleted + tasksCompletedDelta,
          tasksTotal: currentStats.tasksTotal + tasksTotalDelta
      };

      const updatedUser = { ...user, stats: newStats };
      setUser(updatedUser);
      localStorage.setItem('pm_user_session', JSON.stringify(updatedUser));
  };

  const addNotification = (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error' | 'ai' = 'info') => {
    const id = Date.now().toString() + Math.random().toString();
    setNotifications(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  // Smart Notification Engine
  useEffect(() => {
     if (!user) return;
     
     // 1. Initial Greeting
     const welcomeTimer = setTimeout(() => {
         const hour = new Date().getHours();
         let greeting = "Good morning";
         if (hour >= 12) greeting = "Good afternoon";
         if (hour >= 17) greeting = "Good evening";
         addNotification("Prerna AI", `${greeting}, ${user.name}! Let's make today productive.`, "ai");
     }, 3500);

     // 2. Periodic Checks (Focus, Tasks, Wellness)
     const interval = setInterval(() => {
        // Context-aware checks using localStorage to bypass scope issues if Dashboard isn't mounted
        const savedTasks = localStorage.getItem('pm_user_tasks');
        const tasks = savedTasks ? JSON.parse(savedTasks) : [];
        const incompleteCount = tasks.filter((t: any) => !t.completed).length;
        
        const roll = Math.random();
        
        // Priority: Task Reminders (30% chance if tasks pending)
        if (incompleteCount > 0 && roll < 0.3) {
             addNotification(
                 "Task Reminder", 
                 `You have ${incompleteCount} pending tasks. Knock one out now?`, 
                 "warning"
             );
        }
        // Priority: Focus Nudge (30% chance)
        else if (roll < 0.6) {
             const msgs = [
                 "Deep work is the key to mastery. Try a 25m session.",
                 "Minimize distractions for better focus.",
                 "Have you reached your daily study goal?"
             ];
             addNotification(
                 "Focus Helper", 
                 msgs[Math.floor(Math.random() * msgs.length)], 
                 "info"
             );
        }
        // Priority: General Motivation / Wellness (40% chance)
        else {
             const msgs = [
                 "Hydration check! Drink some water.",
                 "Posture check: Sit up straight and relax your shoulders.",
                 "You are doing great. Keep pushing forward!",
                 "Consistency > Intensity. Just keep showing up.",
                 "Take a deep breath. In... and out...",
                 "Want to test your knowledge? Try a quiz!"
             ];
             const msg = msgs[Math.floor(Math.random() * msgs.length)];
             addNotification("Prerna AI", msg, "ai");
        }
     }, 60000); // Check every 60 seconds

     return () => {
         clearInterval(interval);
         clearTimeout(welcomeTimer);
     };
  }, [user]);

  return (
    <AppContext.Provider value={{ user, setUser: handleSetUser, logout, updateXP, updateStats, dailyQuote, showBirthday, voiceGender, setVoiceGender: handleSetVoice, addNotification }}>
      {showBirthday && (
        <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center">
            {Array.from({length: 50}).map((_, i) => (
                <div key={i} className="confetti-piece" style={{
                    left: `${Math.random() * 100}vw`,
                    animationDelay: `${Math.random() * 2}s`,
                    backgroundColor: ['#ff9933', '#ffffff', '#138808'][Math.floor(Math.random() * 3)]
                }}></div>
            ))}
            <div className="glass-panel-ultra p-8 rounded-2xl animate-bounce text-center pointer-events-auto border border-orange-500/50 shadow-[0_0_50px_rgba(255,153,51,0.5)] bg-white/90">
                <h2 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-green-500 font-rajdhani">
                    Happy Birthday!
                </h2>
                <p className="text-gray-700 mt-4 text-xl">PathMentor AI wishes you a fantastic year ahead!</p>
            </div>
        </div>
      )}
      
      {/* Notification Container */}
      <div className="fixed top-24 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
          {notifications.map(n => (
              <div key={n.id} className={`pointer-events-auto w-80 p-4 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] border backdrop-blur-xl animate-slide-in-right flex items-start gap-3 transition-all duration-300 hover:scale-102 cursor-pointer ${
                  n.type === 'ai' ? 'bg-white/95 border-l-4 border-l-purple-500 border-white/50 shadow-purple-500/10' : 
                  n.type === 'success' ? 'bg-white/95 border-l-4 border-l-green-500 border-white/50 shadow-green-500/10' :
                  n.type === 'error' ? 'bg-white/95 border-l-4 border-l-red-500 border-white/50 shadow-red-500/10' :
                  n.type === 'warning' ? 'bg-white/95 border-l-4 border-l-orange-500 border-white/50 shadow-orange-500/10' :
                  'bg-white/95 border-l-4 border-l-blue-500 border-white/50 shadow-blue-500/10'
              }`}>
                  <div className={`mt-1 p-2 rounded-full shrink-0 ${
                      n.type === 'ai' ? 'bg-purple-100 text-purple-600 animate-pulse' : 
                      n.type === 'success' ? 'bg-green-100 text-green-600' : 
                      n.type === 'error' ? 'bg-red-100 text-red-600' : 
                      n.type === 'warning' ? 'bg-orange-100 text-orange-600' :
                      'bg-blue-100 text-blue-600'
                  }`}>
                      {n.type === 'ai' ? <Sparkles size={18} /> : 
                       n.type === 'success' ? <CheckCircle2 size={18} /> : 
                       n.type === 'error' ? <AlertCircle size={18} /> : 
                       <Info size={18} />}
                  </div>
                  <div className="flex-1">
                      <h4 className={`font-bold text-sm font-rajdhani tracking-wide ${
                          n.type === 'ai' ? 'text-purple-700' : 'text-gray-800'
                      }`}>{n.title}</h4>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed font-medium">{n.message}</p>
                  </div>
                  <button onClick={() => setNotifications(prev => prev.filter(x => x.id !== n.id))} className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-lg transition"><X size={14}/></button>
              </div>
          ))}
      </div>

      <HashRouter>
        <Routes>
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          
          {/* Protected Routes */}
          <Route path="/" element={user ? <Layout><Dashboard /></Layout> : <Navigate to="/login" />} />
          <Route path="/stress" element={user ? <Layout><PersonaSection type="STRESS" /></Layout> : <Navigate to="/login" />} />
          <Route path="/medical" element={user ? <Layout><PersonaSection type="MEDICAL" /></Layout> : <Navigate to="/login" />} />
          <Route path="/yoga" element={user ? <Layout><PersonaSection type="YOGA" /></Layout> : <Navigate to="/login" />} />
          <Route path="/reform" element={user ? <Layout><PersonaSection type="REFORM" /></Layout> : <Navigate to="/login" />} />
          
          <Route path="/prerna" element={user ? <Layout><PrernaChat /></Layout> : <Navigate to="/login" />} />
          <Route path="/study" element={user ? <Layout><SmartStudy /></Layout> : <Navigate to="/login" />} />
          <Route path="/market" element={user ? <Layout><Marketplace /></Layout> : <Navigate to="/login" />} />
          <Route path="/games" element={user ? <Layout><QuizGame /></Layout> : <Navigate to="/login" />} />
          <Route path="/history" element={user ? <Layout><HistoryPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/profile" element={user ? <Layout><Profile /></Layout> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </HashRouter>
    </AppContext.Provider>
  );
}
