import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RideProvider } from './context/RideContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './pages/LandingPage';
import { RiderView } from './pages/RiderView';
import { DriverView } from './pages/DriverView';
import { AdminView } from './pages/AdminView';

const MainContent: React.FC = () => {
  const { activeView, role } = useAuth();

  if (activeView === 'LANDING') {
    return <LandingPage />;
  }

  return (
    <main className="flex-1">
      {role === 'RIDER' && <RiderView />}
      {role === 'DRIVER' && <DriverView />}
      {role === 'ADMIN' && <AdminView />}
    </main>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <RideProvider>
        <div className="min-h-screen flex flex-col bg-white text-slate-950">
          <Navbar />
          <MainContent />
          <AuthModal />
        </div>
      </RideProvider>
    </AuthProvider>
  );
};

export default App;
