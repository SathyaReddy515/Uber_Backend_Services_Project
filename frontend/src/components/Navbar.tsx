import React from 'react';
import { Car, LogOut, UserRound, Shield, User, Home, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

export const Navbar: React.FC = () => {
  const {
    user,
    role,
    setRole,
    isAuthenticated,
    openAuthModal,
    logout,
    activeView,
    setActiveView,
  } = useAuth();

  const isApp = activeView === 'APP';

  const roles: { id: Role; label: string; icon: React.ReactNode }[] = [
    { id: 'RIDER', label: 'Rider View', icon: <User className="h-3.5 w-3.5" /> },
    { id: 'DRIVER', label: 'Captain View', icon: <Car className="h-3.5 w-3.5" /> },
    { id: 'ADMIN', label: 'Admin Ops', icon: <Shield className="h-3.5 w-3.5" /> },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b px-4 py-3.5 backdrop-blur-xl lg:px-8 transition-colors ${
        isApp
          ? 'border-white/10 bg-zinc-950/90 text-white'
          : 'border-slate-200/80 bg-white/90 text-slate-950'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveView('LANDING')} className="flex items-center gap-3 text-left">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-lg ${
                isApp ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-blue-600 shadow-blue-600/20'
              }`}
            >
              <Car className={`h-5 w-5 ${isApp ? 'text-black' : 'text-white'}`} />
            </span>
            <span>
              <span className={`block text-lg font-extrabold tracking-tight ${isApp ? 'text-white' : 'text-slate-950'}`}>
                RideFlow
              </span>
              <span className={`hidden text-[11px] font-medium sm:block ${isApp ? 'text-zinc-400' : 'text-slate-500'}`}>
                {isApp ? 'Uber & Rapido Microservices Engine' : 'Move freely, arrive happy'}
              </span>
            </span>
          </button>

          {isApp && (
            <button
              onClick={() => setActiveView('LANDING')}
              className="hidden sm:flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-400 hover:bg-white/5 hover:text-white transition"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Landing Page</span>
            </button>
          )}
        </div>

        {/* Center RBAC Role Switcher in App View */}
        {isApp && (
          <div className="hidden md:flex items-center gap-1 rounded-full border border-white/10 bg-zinc-900 p-1">
            {roles.map((r) => (
              <button
                key={r.id}
                onClick={() => setRole(r.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  role === r.id
                    ? 'bg-white text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {r.icon}
                <span>{r.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          {isApp && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-mono font-bold text-emerald-400">
              <Wallet className="h-3.5 w-3.5" />
              <span>₹450.00</span>
            </div>
          )}

          {isAuthenticated && user ? (
            <div
              className={`flex items-center gap-2 rounded-full border py-1 pl-3 pr-1 shadow-sm ${
                isApp ? 'border-white/10 bg-zinc-900' : 'border-slate-200 bg-white'
              }`}
            >
              <span
                className={`hidden max-w-[140px] truncate text-xs font-semibold sm:block ${
                  isApp ? 'text-zinc-200' : 'text-slate-700'
                }`}
              >
                {user.name}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  isApp ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-50 text-blue-600'
                }`}
              >
                {role}
              </span>
              <button
                onClick={logout}
                title="Sign out"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                  isApp
                    ? 'bg-zinc-800 text-zinc-400 hover:bg-red-500/20 hover:text-red-400'
                    : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600'
                }`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('RIDER')}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <UserRound className="h-4 w-4" />
              Sign in
            </button>
          )}
        </div>
      </div>

      {/* Mobile Role Switcher */}
      {isApp && (
        <div className="mt-2.5 flex md:hidden items-center justify-center gap-1 rounded-xl border border-white/10 bg-zinc-900 p-1">
          {roles.map((r) => (
            <button
              key={r.id}
              onClick={() => setRole(r.id)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                role === r.id ? 'bg-white text-black' : 'text-zinc-400'
              }`}
            >
              {r.icon}
              <span>{r.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
