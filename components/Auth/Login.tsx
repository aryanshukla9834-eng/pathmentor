
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../App';
import { User } from '../../types';
import { ArrowRight, UserPlus, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { registerUser, loginUser } from '../../services/storageService';
import { signInWithGoogle } from '../../services/authService';

const Login = () => {
  const { setUser } = useAppContext();
  const [isSignUp, setIsSignUp] = useState(false); // Default to Sign In
  const [isRegistered, setIsRegistered] = useState(true); 
  const [blinkHeader, setBlinkHeader] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '', classGrade: '', section: '', gender: '', age: '', email: '', password: '', dob: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMsg(''); // Clear error on typing
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    setTimeout(() => {
      const newUser: User = {
          name: formData.name || 'Student',
          email: formData.email,
          age: parseInt(formData.age) || 16,
          classGrade: formData.classGrade || '10',
          section: formData.section || 'A',
          gender: formData.gender || 'Male',
          dob: formData.dob || '2000-01-01',
          xp: 0,
          level: 1,
          badges: [],
          stats: {
            focusMinutes: 0,
            tasksCompleted: 0,
            tasksTotal: 0
          }
      };

      const result = registerUser(newUser, formData.password);

      if (result.success) {
          setIsRegistered(true);
          setIsSignUp(false);
          setBlinkHeader(true);
          setTimeout(() => setBlinkHeader(false), 2500); 
          // Auto fill email for convenience
          setFormData(prev => ({...prev, password: ''})); 
      } else {
          setErrorMsg(result.message);
      }
      setIsLoading(false);
    }, 1000);
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    setTimeout(() => {
        const result = loginUser(formData.email, formData.password);
        
        if (result.success && result.user) {
            setUser(result.user);
        } else {
            setErrorMsg(result.message);
        }
        setIsLoading(false);
    }, 1000);
  };

  const handleGoogleSignIn = async () => {
      setIsLoading(true);
      setErrorMsg('');
      
      try {
          const user = await signInWithGoogle();
          if (user) {
              setUser(user);
              // Successful login will automatically redirect due to App.tsx logic
          }
      } catch (error: any) {
          console.error(error);
          setErrorMsg(error.message || "Google Sign-In failed.");
      } finally {
          setIsLoading(false);
      }
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      
      {/* Background Layer - Fixed behind content */}
      <div className="bg-tricolour-light"></div>
      
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8 z-10">
          
          {/* Left Side: Welcome / Branding */}
          <div className="flex flex-col justify-center items-start p-8 animate-[fadeIn_0.5s_ease-out]">
               <h1 className="text-5xl lg:text-7xl font-rajdhani font-bold text-gray-800 mb-2">
                   Welcome
               </h1>
               <h2 className="text-4xl lg:text-6xl font-rajdhani font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-green-600 mb-8">
                   Future Leader
               </h2>
               <p className="text-gray-500 text-lg mb-8 max-w-md leading-relaxed">
                   PathMentor is your futuristic AI companion for education, mental health, and personal growth.
               </p>
               
               {/* Premium Photo Frame Card */}
               <div className="glass-panel-light p-2 rounded-2xl shadow-xl transform rotate-2 hover:rotate-0 transition-transform duration-500">
                  <div className="relative w-full h-48 md:h-64 rounded-xl overflow-hidden bg-white">
                      <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop" alt="Student" className="w-full h-full object-cover opacity-90" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-4">
                          <span className="text-white font-rajdhani font-bold text-xl tracking-widest">PATHMENTOR'S DASHBOARD</span>
                      </div>
                      <div className="absolute top-0 right-0 w-20 h-20 bg-orange-500/20 blur-xl animate-pulse"></div>
                  </div>
               </div>
          </div>

          {/* Right Side: Auth Forms */}
          <div className="flex items-center justify-center">
             <div className="relative w-full max-w-md">

                 {/* Tab Switcher */}
                 <div className="glass-panel-light p-1 rounded-full flex mb-6 shadow-sm border border-white/50">
                    <button 
                       onClick={() => setIsSignUp(true)} 
                       className={`flex-1 py-2 rounded-full text-sm font-bold transition-all ${isSignUp ? 'bg-white shadow text-orange-500' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                       SIGN UP
                    </button>
                    <button 
                       onClick={() => setIsSignUp(false)} 
                       className={`flex-1 py-2 rounded-full text-sm font-bold transition-all flex items-center justify-center gap-2 ${!isSignUp ? 'bg-white shadow text-green-600' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                       SIGN IN
                    </button>
                 </div>

                 {/* Error Message */}
                 {errorMsg && (
                    <div className="mb-4 p-3 bg-red-100 border border-red-200 text-red-600 rounded-xl text-sm font-bold flex items-center gap-2 animate-[shake_0.5s]">
                        <AlertCircle size={16} /> {errorMsg}
                    </div>
                 )}

                 {/* Sign Up Card */}
                 {isSignUp ? (
                    <div className={`glass-panel-light p-8 rounded-3xl shadow-[0_10px_40px_rgba(255,153,51,0.1)] border border-orange-100 relative overflow-hidden animate-[fadeIn_0.5s]`}>
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-orange-300"></div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                           <UserPlus className="text-orange-500" /> Create Profile
                        </h3>
                        <form onSubmit={handleSignUp} className="space-y-4">
                            <input 
                                name="name" 
                                value={formData.name}
                                placeholder="Full Name" 
                                onChange={handleChange} 
                                className="w-full p-3 rounded-xl glass-input-light relative z-10" 
                                required 
                            />
                            <div className="flex gap-3">
                                <input 
                                    name="classGrade" 
                                    value={formData.classGrade}
                                    placeholder="Class" 
                                    onChange={handleChange} 
                                    className="w-1/2 p-3 rounded-xl glass-input-light relative z-10" 
                                    required 
                                />
                                <input 
                                    name="section" 
                                    value={formData.section}
                                    placeholder="Sec" 
                                    onChange={handleChange} 
                                    className="w-1/2 p-3 rounded-xl glass-input-light relative z-10" 
                                    required 
                                />
                            </div>
                            <div className="flex gap-3">
                                <select 
                                    name="gender" 
                                    value={formData.gender}
                                    onChange={handleChange} 
                                    className="w-1/2 p-3 rounded-xl glass-input-light text-gray-600 relative z-10" 
                                    required
                                >
                                    <option value="">Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                                <input 
                                    name="age" 
                                    value={formData.age}
                                    type="number" 
                                    placeholder="Age" 
                                    onChange={handleChange} 
                                    className="w-1/2 p-3 rounded-xl glass-input-light relative z-10" 
                                    required 
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Email</label>
                                <input 
                                    name="email" 
                                    value={formData.email}
                                    type="email" 
                                    placeholder="Enter your email" 
                                    onChange={handleChange} 
                                    className="w-full p-3 rounded-xl glass-input-light relative z-10" 
                                    required 
                                />
                            </div>
                            <input 
                                name="password" 
                                value={formData.password}
                                type="password" 
                                placeholder="Create Password" 
                                onChange={handleChange} 
                                className="w-full p-3 rounded-xl glass-input-light relative z-10" 
                                required 
                            />
                            
                            <button type="submit" disabled={isLoading} className="w-full py-3 mt-4 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 relative z-10 disabled:opacity-70">
                                {isLoading ? <><Loader2 className="animate-spin" size={18} /> Registering...</> : <><ArrowRight size={18} /> Complete Sign Up</>}
                            </button>
                        </form>
                    </div>
                 ) : (
                    /* Sign In Card */
                    <div className={`glass-panel-light p-8 rounded-3xl shadow-[0_10px_40px_rgba(19,136,8,0.1)] border border-green-100 relative overflow-hidden animate-[fadeIn_0.5s] ${blinkHeader ? 'animate-blink-5' : ''}`}>
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 to-green-300"></div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                           <CheckCircle2 className="text-green-600" /> Welcome Back
                        </h3>
                        
                        {/* Google Sign In Button */}
                        <button 
                            onClick={handleGoogleSignIn}
                            disabled={isLoading}
                            className="w-full py-3 mb-6 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 transition shadow-sm flex items-center justify-center gap-3 relative z-10 disabled:opacity-70 group"
                        >
                            {isLoading ? (
                                <Loader2 className="animate-spin text-blue-500" size={20} />
                            ) : (
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                            )}
                            {isLoading ? 'Connecting...' : 'Continue with Google'}
                        </button>
                        
                        <div className="flex items-center gap-3 mb-6">
                            <div className="h-px bg-gray-200 flex-1"></div>
                            <span className="text-xs text-gray-400 font-bold uppercase">Or login with email</span>
                            <div className="h-px bg-gray-200 flex-1"></div>
                        </div>

                        <form onSubmit={handleSignIn} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Email</label>
                                <input 
                                    name="email" 
                                    value={formData.email}
                                    type="email" 
                                    placeholder="Enter your email" 
                                    onChange={handleChange} 
                                    className="w-full p-4 rounded-xl glass-input-light font-medium relative z-10" 
                                    required 
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Password</label>
                                <input 
                                    name="password" 
                                    value={formData.password}
                                    type="password" 
                                    placeholder="••••••••" 
                                    onChange={handleChange} 
                                    className="w-full p-4 rounded-xl glass-input-light font-medium relative z-10" 
                                    required 
                                />
                            </div>
                            
                            <button type="submit" disabled={isLoading} className="w-full py-4 mt-6 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 transition shadow-lg shadow-green-600/30 relative z-10 disabled:opacity-70">
                                {isLoading ? <><Loader2 className="animate-spin" size={18} /> Authenticating...</> : 'Access Dashboard'}
                            </button>
                        </form>
                    </div>
                 )}
             </div>
          </div>
      </div>
    </div>
  );
};

export default Login;
