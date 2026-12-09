import React from 'react';
import { Car, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, openAuthModal, logout, activeView, setActiveView } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-xl lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <button onClick={() => setActiveView('LANDING')} className="flex items-center gap-3 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
            <Car className="h-5 w-5 text-white" />
          </span>
          <span>
            <span className="block text-lg font-extrabold tracking-tight text-slate-950">RideFlow</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">Move freely, arrive happy</span>
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-4">
          {activeView === 'APP' && (
            <button onClick={() => setActiveView('LANDING')} className="hidden text-sm font-semibold text-slate-600 hover:text-blue-600 sm:block">
              Book a ride
            </button>
          )}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1 shadow-sm">
              <span className="hidden max-w-[130px] truncate text-sm font-semibold text-slate-700 sm:block">{user.name}</span>
              <button onClick={logout} title="Sign out" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-red-50 hover:text-red-600">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button onClick={() => openAuthModal('RIDER')} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">
              <UserRound className="h-4 w-4" />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
