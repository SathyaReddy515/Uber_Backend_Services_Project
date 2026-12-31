import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  role: Role;
  token: string | null;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  modalDefaultRole: Role;
  activeView: 'LANDING' | 'APP';
  setActiveView: (view: 'LANDING' | 'APP') => void;
  setRole: (role: Role) => void;
  openAuthModal: (defaultRole?: Role) => void;
  closeAuthModal: () => void;
  requestOtp: (phone: string) => Promise<boolean>;
  loginWithOtp: (phone: string, otp: string, role?: Role, name?: string) => Promise<boolean>;
  loginAsDemoRole: (targetRole: Role) => void;
  logout: () => void;
}

const DEMO_USERS: Record<Role, User> = {
  RIDER: {
    id: 'demo-rider-1',
    phone: '+91 98765 00001',
    name: 'Sathya G. (Rider)',
    role: 'RIDER',
    status: 'ACTIVE',
  },
  DRIVER: {
    id: 'driver-001',
    phone: '+91 98765 43210',
    name: 'Rajesh Kumar (Captain)',
    role: 'DRIVER',
    status: 'ACTIVE',
  },
  ADMIN: {
    id: 'demo-admin-1',
    phone: '+91 98765 99999',
    name: 'Admin Command',
    role: 'ADMIN',
    status: 'ACTIVE',
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('rideflow_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('rideflow_token') || null;
  });

  const [role, setRoleState] = useState<Role>(() => {
    const saved = localStorage.getItem('rideflow_role') as Role;
    return saved || 'RIDER';
  });

  const [activeView, setActiveView] = useState<'LANDING' | 'APP'>('LANDING');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [modalDefaultRole, setModalDefaultRole] = useState<Role>('RIDER');

  useEffect(() => {
    if (user) {
      localStorage.setItem('rideflow_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('rideflow_user');
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('rideflow_token', token);
    } else {
      localStorage.removeItem('rideflow_token');
    }
  }, [token]);

  const setRole = (newRole: Role) => {
    setRoleState(newRole);
    localStorage.setItem('rideflow_role', newRole);
  };

  const requestOtp = async (phone: string): Promise<boolean> => {
    try {
      await api.sendOtp(phone);
      return true;
    } catch (err) {
      console.warn('Auth service offline, falling back to demo OTP 123456', err);
      return true;
    }
  };

  const loginWithOtp = async (
    phone: string,
    otp: string,
    desiredRole?: Role,
    name?: string
  ): Promise<boolean> => {
    const targetRole = desiredRole || role;
    try {
      const res = await api.verifyOtp(phone, otp, targetRole, name);
      if (res.token && res.user) {
        setUser(res.user);
        setToken(res.token);
        setRole(res.user.role || targetRole);
        setIsAuthModalOpen(false);
        setActiveView('APP');
        return true;
      }
    } catch (err) {
      console.warn('OTP verify fallback check', err);
      if (otp === '123456') {
        const fallbackUser: User = {
          id: `demo-${targetRole.toLowerCase()}-${phone.slice(-4)}`,
          phone: `+91 ${phone}`,
          name: name?.trim() || DEMO_USERS[targetRole].name,
          role: targetRole,
          status: 'ACTIVE',
        };
        setUser(fallbackUser);
        setToken(`demo-jwt-${targetRole.toLowerCase()}`);
        setRole(targetRole);
        setIsAuthModalOpen(false);
        setActiveView('APP');
        return true;
      }
    }
    return false;
  };

  const loginAsDemoRole = (targetRole: Role) => {
    setUser(DEMO_USERS[targetRole]);
    setToken(`demo-jwt-${targetRole.toLowerCase()}`);
    setRole(targetRole);
    setIsAuthModalOpen(false);
    setActiveView('APP');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('rideflow_user');
    localStorage.removeItem('rideflow_token');
    setActiveView('LANDING');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        isAuthenticated: !!token,
        isAuthModalOpen,
        modalDefaultRole,
        activeView,
        setActiveView,
        setRole,
        openAuthModal: (defaultRole: Role = 'RIDER') => {
          setModalDefaultRole(defaultRole);
          setIsAuthModalOpen(true);
        },
        closeAuthModal: () => setIsAuthModalOpen(false),
        loginWithOtp,
        loginAsDemoRole,
        requestOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
