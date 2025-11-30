
import React from 'react';
import { useAppContext } from '../../App';
import { User, Shield, Mail, Calendar, School, Trophy, Star, Users } from 'lucide-react';
import { ADMIN_EMAILS } from '../../types';
import { getAllUsers } from '../../services/storageService';

const Profile = () => {
  const { user } = useAppContext();

  if (!user) return null;

  const isAdmin = ADMIN_EMAILS.includes(user.email);
  const allUsers = isAdmin ? getAllUsers() : [];

  return (
    <div className="h-full flex flex-col items-center p-4 overflow-y-auto custom-scrollbar">
       <div className="w-full max-w-4xl glass-panel-light rounded-3xl p-8 md:p-12 shadow-2xl border border-white bg-white/60 relative overflow-hidden mb-8">
          
          {/* Background Decor */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-green-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

          <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
             
             {/* Profile Photo (Google Photo or Abstract Initial) with Neon Ring */}
             <div className="relative group">
                <div className="absolute inset-[-10px] rounded-full bg-gradient-to-tr from-orange-500 via-white to-green-500 animate-spin-slow opacity-80 blur-md group-hover:blur-lg transition-all"></div>
                <div className="relative w-40 h-40 rounded-full overflow-hidden border-4 border-white shadow-2xl flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-200">
                    {user.photoURL ? (
                        <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                        <span className="text-6xl font-bold font-rajdhani text-gray-400">
                            {user.name.charAt(0).toUpperCase()}
                        </span>
                    )}
                </div>
                <div className="absolute bottom-2 right-2 bg-gradient-to-r from-orange-500 to-green-500 p-2 rounded-full border-2 border-white shadow-lg">
                    {isAdmin ? <Shield size={16} className="text-white" /> : <Trophy size={16} className="text-white" />}
                </div>
             </div>

             {/* Info */}
             <div className="flex-1 text-center md:text-left space-y-6">
                <div>
                    <h1 className="text-4xl font-bold font-rajdhani text-gray-800 flex items-center gap-3 justify-center md:justify-start">
                        {user.name}
                        {isAdmin && <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-sans tracking-wide">ADMIN</span>}
                    </h1>
                    <p className="text-gray-500 font-medium">Future Scholar • Level {user.level}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white/80 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-500"><Mail size={18}/></div>
                        <div className="text-left">
                            <p className="text-xs text-gray-400 font-bold uppercase">Email</p>
                            <p className="text-sm font-semibold text-gray-700 truncate max-w-[150px]">{user.email}</p>
                        </div>
                    </div>
                    <div className="p-4 bg-white/80 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg text-purple-500"><School size={18}/></div>
                        <div className="text-left">
                            <p className="text-xs text-gray-400 font-bold uppercase">Class</p>
                            <p className="text-sm font-semibold text-gray-700">{user.classGrade} - {user.section}</p>
                        </div>
                    </div>
                    <div className="p-4 bg-white/80 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                        <div className="p-2 bg-pink-100 rounded-lg text-pink-500"><Calendar size={18}/></div>
                        <div className="text-left">
                            <p className="text-xs text-gray-400 font-bold uppercase">Age</p>
                            <p className="text-sm font-semibold text-gray-700">{user.age} Years</p>
                        </div>
                    </div>
                    <div className="p-4 bg-white/80 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                        <div className="p-2 bg-yellow-100 rounded-lg text-yellow-500"><Star size={18}/></div>
                        <div className="text-left">
                            <p className="text-xs text-gray-400 font-bold uppercase">Total XP</p>
                            <p className="text-sm font-semibold text-gray-700">{user.xp} XP</p>
                        </div>
                    </div>
                </div>
             </div>
          </div>
          
          <div className="mt-10 pt-8 border-t border-gray-200/50">
              <h3 className="font-bold text-gray-400 uppercase tracking-widest text-sm mb-4 text-center md:text-left">Badges & Achievements</h3>
              <div className="flex flex-wrap justify-center md:justify-start gap-4">
                  {['Early Adopter', 'Quiz Master', 'Focus Guru'].map((badge, i) => (
                      <div key={i} className="px-4 py-2 bg-gradient-to-r from-gray-100 to-white border border-gray-200 rounded-full text-xs font-bold text-gray-600 shadow-sm flex items-center gap-2">
                          <Trophy size={12} className="text-orange-400" /> {badge}
                      </div>
                  ))}
              </div>
          </div>

       </div>

       {/* Admin Panel */}
       {isAdmin && (
           <div className="w-full max-w-4xl glass-panel-light rounded-3xl p-8 border-t-4 border-red-500 bg-white/70">
               <h2 className="text-2xl font-bold font-rajdhani text-gray-800 mb-6 flex items-center gap-2">
                   <Users className="text-red-500" /> Admin Overview
               </h2>
               <div className="overflow-x-auto">
                   <table className="w-full text-left">
                       <thead>
                           <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase tracking-wider">
                               <th className="pb-3 pl-2">Name</th>
                               <th className="pb-3">Email</th>
                               <th className="pb-3">Class</th>
                               <th className="pb-3">Level</th>
                               <th className="pb-3">XP</th>
                           </tr>
                       </thead>
                       <tbody className="text-sm text-gray-700">
                           {allUsers.map((u, i) => (
                               <tr key={i} className="border-b border-gray-100 hover:bg-white/50">
                                   <td className="py-3 pl-2 font-bold">{u.name}</td>
                                   <td className="py-3 text-gray-500">{u.email}</td>
                                   <td className="py-3">{u.classGrade}-{u.section}</td>
                                   <td className="py-3 font-bold text-orange-500">Lvl {u.level}</td>
                                   <td className="py-3 text-green-600 font-mono">{u.xp}</td>
                               </tr>
                           ))}
                       </tbody>
                   </table>
               </div>
           </div>
       )}
    </div>
  );
};

export default Profile;
