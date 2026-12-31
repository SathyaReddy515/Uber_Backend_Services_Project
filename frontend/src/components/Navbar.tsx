import React from 'react';
import { Car, LogOut, UserRound, Shield, User, Home, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRide } from '../context/RideContext';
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
  const { walletBalance } = useRide();

  const isApp = activeView === 'APP';

  const roles: { id: Role; label: string; icon: React.ReactNode }[] = [
    { id: 'RIDER', label: 'Rider View', icon: <User className="h-3.5 w-3.5" /> },
    { id: 'DRIVER', label: 'Captain View', icon: <Car className="h-3.5 w-3.5" /> },
    { id: 'ADMIN', label: 'Admin Ops', icon: <Shield className="h-3.5 w-3.5" /> },
  ];

  return (
    <header
      className={`sticky top-0 z-[1100] border-b px-4 py-3.5 backdrop-blur-xl lg:px-8 transition-colors ${
        isApp
          ? 'border-white/15 bg-black/95 text-white shadow-lg shadow-black/40'
          : 'border-zinc-200 bg-white/95 text-black'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveView('LANDING')} className="flex items-center gap-3 text-left">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 shadow-lg shadow-orange-500/25">
              <Car className="h-5 w-5 text-white" />
            </span>
            <span>
              <span className={`block text-lg font-extrabold tracking-tight ${isApp ? 'text-white' : 'text-black'}`}>
                RideFlow
              </span>
              <span className={`hidden text-[11px] font-medium sm:block ${isApp ? 'text-zinc-400' : 'text-zinc-500'}`}>
                {isApp ? 'Uber & Rapido Microservices Engine' : 'Fast • Reliable • Urban Mobility'}
              </span>
            </span>
          </button>

          {isApp && (
            <button
              onClick={() => setActiveView('LANDING')}
              className="hidden sm:flex items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white hover:border-orange-500 hover:text-orange-400 transition"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Landing</span>
            </button>
          )}
        </div>

        {/* Center RBAC Role Switcher in App View */}
        {isApp && (
          <div className="hidden md:flex items-center gap-1 rounded-full border border-white/15 bg-zinc-900 p-1">
            {roles.map((r) => (
              <button
                key={r.id}
                onClick={() => setRole(r.id)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  role === r.id
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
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
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-mono font-bold text-orange-400">
              <Wallet className="h-3.5 w-3.5" />
              <span>₹{walletBalance.toFixed(2)}</span>
            </div>
          )}

          {isAuthenticated && user ? (
            <div
              className={`flex items-center gap-2 rounded-full border py-1 pl-3 pr-1 shadow-sm ${
                isApp ? 'border-white/15 bg-zinc-900' : 'border-zinc-200 bg-white'
              }`}
            >
              <span
                className={`hidden max-w-[140px] truncate text-xs font-semibold sm:block ${
                  isApp ? 'text-white' : 'text-zinc-800'
                }`}
              >
                {user.name}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isApp ? 'bg-orange-500 text-white' : 'bg-black text-white'
                }`}
              >
                {role}
              </span>
              {!isApp && (
                <button
                  onClick={() => setActiveView('APP')}
                  className="rounded-full bg-orange-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-orange-600 transition"
                >
                  Open App
                </button>
              )}
              <button
                onClick={logout}
                title="Sign out"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                  isApp
                    ? 'bg-zinc-800 text-zinc-300 hover:bg-orange-500 hover:text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-black hover:text-white'
                }`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => openAuthModal('DRIVER')}
                className="hidden sm:inline-flex items-center rounded-xl border border-black bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-black hover:text-white"
              >
                Captain Login
              </button>
              <button
                onClick={() => openAuthModal('RIDER')}
                className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
              >
                <UserRound className="h-4 w-4" />
                Sign in
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Role Switcher */}
      {isApp && (
        <div className="mt-2.5 flex md:hidden items-center justify-center gap-1 rounded-xl border border-white/15 bg-zinc-900 p-1">
          {roles.map((r) => (
            <button
              key={r.id}
              onClick={() => setRole(r.id)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                role === r.id ? 'bg-orange-500 text-white' : 'text-zinc-300'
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
