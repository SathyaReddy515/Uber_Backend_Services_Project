import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RideProvider } from './context/RideContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './pages/LandingPage';
import { RiderView } from './pages/RiderView';
import { DriverView } from './pages/DriverView';
import { AdminView } from './pages/AdminView';

const AppShell: React.FC = () => {
  const { activeView, role } = useAuth();
  const isApp = activeView === 'APP';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isApp ? 'bg-black text-white' : 'bg-white text-slate-950'
      }`}
    >
      <Navbar />
      {!isApp ? (
        <LandingPage />
      ) : (
        <main className="flex-1">
          {role === 'RIDER' && <RiderView />}
          {role === 'DRIVER' && <DriverView />}
          {role === 'ADMIN' && <AdminView />}
        </main>
      )}
      <AuthModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <RideProvider>
        <AppShell />
      </RideProvider>
    </AuthProvider>
  );
};

export default App;
