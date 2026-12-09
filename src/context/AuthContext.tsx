import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isGoogle?: boolean;
  plan: 'free' | 'starter' | 'creator' | 'pro' | 'agency';
  planName: string;
  minutes: number;
  totalMinutes: number;
  credits: number; // backward compatibility
  totalCredits: number;
  currency: 'INR' | 'USD';
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (name: string, email: string, password?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  upgradePlan: (planId: 'free' | 'starter' | 'creator' | 'pro' | 'agency', currency: 'INR' | 'USD') => void;
  useCredit: (count?: number) => boolean;
  useMinutes: (count?: number) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'viralclip_user_session';

const PLAN_MINUTES: Record<string, { minutes: number; name: string }> = {
  free: { minutes: 5, name: 'Free Trial' },
  starter: { minutes: 30, name: 'Starter Pack' },
  creator: { minutes: 60, name: 'Creator Pack' },
  pro: { minutes: 160, name: 'Pro Pack' },
  agency: { minutes: 500, name: 'Agency Pack (4K)' }
};

const PLAN_MINUTES_USD: Record<string, { minutes: number; name: string }> = {
  free: { minutes: 5, name: 'Free Trial' },
  starter: { minutes: 60, name: 'Starter Plan' },
  creator: { minutes: 180, name: 'Creator Plan' },
  pro: { minutes: 450, name: 'Pro Plan' },
  agency: { minutes: 1000, name: 'Agency Plan' }
};

export const DEFAULT_USER: User = {
  id: 'usr_free_trial',
  name: 'Free Creator',
  email: 'creator@viralclip.ai',
  isGoogle: true,
  plan: 'free',
  planName: 'Free Trial',
  minutes: 5,
  totalMinutes: 5,
  credits: 5,
  totalCredits: 5,
  currency: 'INR',
  createdAt: new Date().toISOString()
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      // Clear legacy flags that accidentally gave users Pro plans
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('has_purchased_')) {
          localStorage.removeItem(k);
        }
      }

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.isGoogle || (parsed.email && parsed.email !== 'creator@viralclip.ai'))) {
          // If the user has not verified a real purchase order, guarantee Free Plan
          const verifiedOrder = localStorage.getItem(`verified_order_${parsed.id}`) || (parsed.email && localStorage.getItem(`verified_order_${parsed.email}`));
          if (!verifiedOrder) {
            parsed.plan = 'free';
            parsed.planName = 'Free Trial';
            parsed.minutes = typeof parsed.minutes === 'number' ? Math.max(0, Math.min(parsed.minutes, 5)) : 5;
            parsed.totalMinutes = 5;
            parsed.credits = parsed.minutes;
            parsed.totalCredits = 5;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          }
          return parsed;
        }
      }
    } catch (e) {}
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const userRef = useRef<User | null>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const saveUserSession = (newUser: User | null) => {
    userRef.current = newUser;
    setUser(newUser);
    if (newUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
      localStorage.setItem(`${STORAGE_KEY}_${newUser.id}`, JSON.stringify(newUser));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  // Sync with Firebase Auth state listener and local storage
  useEffect(() => {
    try {
      // Clean up legacy purchase flags that caused unexpected Pro plans
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith('has_purchased_')) {
          localStorage.removeItem(key);
        }
      }

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: User = JSON.parse(saved);
        parsed.currency = parsed.currency || 'INR';
        const verifiedOrder = localStorage.getItem(`verified_order_${parsed.id}`) || (parsed.email && localStorage.getItem(`verified_order_${parsed.email}`));
        if (!verifiedOrder) {
          parsed.plan = 'free';
          parsed.planName = 'Free Trial';
          parsed.minutes = typeof parsed.minutes === 'number' ? Math.max(0, Math.min(parsed.minutes, 5)) : 5;
          parsed.totalMinutes = 5;
          parsed.credits = parsed.minutes;
          parsed.totalCredits = 5;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        } else {
          parsed.plan = parsed.plan || 'free';
          parsed.planName = parsed.planName || 'Free Trial';
        }
        if (parsed.isGoogle || (parsed.email && parsed.email !== 'creator@viralclip.ai')) {
          setUser(parsed);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch (e) {
      setUser(null);
    }

    try {
      const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
        if (fbUser) {
          const savedCurr = localStorage.getItem('app_currency') === 'USD' ? 'USD' : 'INR';
          let savedMinutes = 5;
          let savedTotal = 5;
          let savedPlan: User['plan'] = 'free';
          let savedPlanName = 'Free Trial';
          let savedCurrency: 'INR' | 'USD' = savedCurr;

          try {
            const verifiedOrder = localStorage.getItem(`verified_order_${fbUser.uid}`) || (fbUser.email && localStorage.getItem(`verified_order_${fbUser.email}`));
            if (verifiedOrder) {
              const userSaved = localStorage.getItem(`${STORAGE_KEY}_${fbUser.uid}`) || (fbUser.email ? localStorage.getItem(`${STORAGE_KEY}_${fbUser.email}`) : null);
              if (userSaved) {
                const parsed = JSON.parse(userSaved);
                if (parsed.currency) savedCurrency = parsed.currency;
                if (typeof parsed.minutes === 'number') savedMinutes = parsed.minutes;
                if (typeof parsed.totalMinutes === 'number') savedTotal = parsed.totalMinutes;
                if (parsed.plan) savedPlan = parsed.plan;
                if (parsed.planName) savedPlanName = parsed.planName;
              }
            } else {
              // Guaranteed Free Plan on login
              savedPlan = 'free';
              savedPlanName = 'Free Trial';
              const userSaved = localStorage.getItem(`${STORAGE_KEY}_${fbUser.uid}`) || (fbUser.email ? localStorage.getItem(`${STORAGE_KEY}_${fbUser.email}`) : null);
              if (userSaved) {
                const parsed = JSON.parse(userSaved);
                if (typeof parsed.minutes === 'number') {
                  savedMinutes = Math.max(0, Math.min(parsed.minutes, 5));
                }
              }
            }
          } catch (e) {}

          const syncedUser: User = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Creator',
            email: fbUser.email || '',
            avatar: fbUser.photoURL || undefined,
            isGoogle: true,
            plan: savedPlan,
            planName: savedPlanName,
            minutes: savedMinutes,
            totalMinutes: savedTotal,
            credits: savedMinutes,
            totalCredits: savedTotal,
            currency: savedCurrency,
            createdAt: new Date().toISOString()
          };
          saveUserSession(syncedUser);
        }
        setIsLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, _password?: string) => {
    setIsLoading(true);
    try {
      await new Promise(res => setTimeout(res, 400));
      const userName = email.split('@')[0];
      const savedCurr = localStorage.getItem('app_currency') === 'USD' ? 'USD' : 'INR';

      let savedMinutes = 5;
      let savedTotal = 5;
      let savedPlan: User['plan'] = 'free';
      let savedPlanName = 'Free Trial';

      try {
        const verifiedOrder = localStorage.getItem(`verified_order_${email}`);
        if (verifiedOrder) {
          const userSaved = localStorage.getItem(`${STORAGE_KEY}_${email}`);
          if (userSaved) {
            const parsed = JSON.parse(userSaved);
            if (typeof parsed.minutes === 'number') savedMinutes = parsed.minutes;
            if (typeof parsed.totalMinutes === 'number') savedTotal = parsed.totalMinutes;
            if (parsed.plan) savedPlan = parsed.plan;
            if (parsed.planName) savedPlanName = parsed.planName;
          }
        } else {
          // Guaranteed Free Plan on login
          savedPlan = 'free';
          savedPlanName = 'Free Trial';
          const userSaved = localStorage.getItem(`${STORAGE_KEY}_${email}`);
          if (userSaved) {
            const parsed = JSON.parse(userSaved);
            if (typeof parsed.minutes === 'number') {
              savedMinutes = Math.max(0, Math.min(parsed.minutes, 5));
            }
          }
        }
      } catch (e) {}

      const loggedUser: User = {
        id: `usr_${Date.now()}`,
        name: userName.charAt(0).toUpperCase() + userName.slice(1),
        email,
        plan: savedPlan,
        planName: savedPlanName,
        minutes: savedMinutes,
        totalMinutes: savedTotal,
        credits: savedMinutes,
        totalCredits: savedTotal,
        currency: savedCurr,
        createdAt: new Date().toISOString()
      };
      saveUserSession(loggedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, _password?: string) => {
    setIsLoading(true);
    try {
      await new Promise(res => setTimeout(res, 400));
      const savedCurr = localStorage.getItem('app_currency') === 'USD' ? 'USD' : 'INR';

      // Brand new registration gets Free Trial Plan with 5 Free Minutes
      const newUser: User = {
        id: `usr_${Date.now()}`,
        name: name.trim() || email.split('@')[0],
        email,
        plan: 'free',
        planName: 'Free Trial',
        minutes: 5,
        totalMinutes: 5,
        credits: 5,
        totalCredits: 5,
        currency: savedCurr,
        createdAt: new Date().toISOString()
      };
      saveUserSession(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      let fbUser: any = null;
      try {
        const result = await signInWithPopup(auth, googleProvider);
        fbUser = result.user;
      } catch (e: any) {
        console.warn('Firebase login popup notice:', e);
      }

      const savedCurr = (localStorage.getItem('app_currency') === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
      const uid = fbUser?.uid || `usr_google_${Date.now()}`;
      const email = fbUser?.email || 'kamarpatan88@gmail.com';
      const name = fbUser?.displayName || email.split('@')[0].replace('.', ' ');
      const avatar = fbUser?.photoURL || undefined;

      // On login, user always receives the Free Plan ('free' / 'Free Trial' with 5 mins)
      let savedMinutes = 5;
      let savedTotal = 5;
      let savedPlan: User['plan'] = 'free';
      let savedPlanName = 'Free Trial';

      try {
        const verifiedOrder = localStorage.getItem(`verified_order_${uid}`) || (email && localStorage.getItem(`verified_order_${email}`));
        if (verifiedOrder) {
          const userSaved = localStorage.getItem(`${STORAGE_KEY}_${uid}`) || (email ? localStorage.getItem(`${STORAGE_KEY}_${email}`) : null);
          if (userSaved) {
            const parsed = JSON.parse(userSaved);
            if (typeof parsed.minutes === 'number') savedMinutes = parsed.minutes;
            if (typeof parsed.totalMinutes === 'number') savedTotal = parsed.totalMinutes;
            if (parsed.plan) savedPlan = parsed.plan;
            if (parsed.planName) savedPlanName = parsed.planName;
          }
        } else {
          // Guaranteed Free Plan
          savedPlan = 'free';
          savedPlanName = 'Free Trial';
          const userSaved = localStorage.getItem(`${STORAGE_KEY}_${uid}`) || (email ? localStorage.getItem(`${STORAGE_KEY}_${email}`) : null);
          if (userSaved) {
            const parsed = JSON.parse(userSaved);
            if (typeof parsed.minutes === 'number') {
              savedMinutes = Math.max(0, Math.min(parsed.minutes, 5));
            }
          }
        }
      } catch (e) {}

      const googleUser: User = {
        id: uid,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        email,
        avatar,
        isGoogle: true,
        plan: savedPlan,
        planName: savedPlanName,
        minutes: savedMinutes,
        totalMinutes: savedTotal,
        credits: savedMinutes,
        totalCredits: savedTotal,
        currency: savedCurr,
        createdAt: new Date().toISOString()
      };
      saveUserSession(googleUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {}
    saveUserSession(null);
  };

  const upgradePlan = (planId: 'free' | 'starter' | 'creator' | 'pro' | 'agency', currency: 'INR' | 'USD') => {
    let currentUser = userRef.current || user;
    if (!currentUser) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) currentUser = JSON.parse(saved);
      } catch (e) {}
    }
    if (!currentUser) return;
    const planMap = currency === 'USD' ? PLAN_MINUTES_USD : PLAN_MINUTES;
    const meta = planMap[planId] || (currency === 'USD' ? { minutes: 60, name: 'Starter Plan' } : { minutes: 30, name: 'Starter Pack' });

    const updatedUser: User = {
      ...currentUser,
      plan: planId,
      planName: meta.name,
      minutes: (currentUser.minutes || 0) + meta.minutes,
      totalMinutes: (currentUser.totalMinutes || 0) + meta.minutes,
      credits: (currentUser.minutes || 0) + meta.minutes,
      totalCredits: (currentUser.totalMinutes || 0) + meta.minutes,
      currency
    };
    if (planId !== 'free') {
      localStorage.setItem(`verified_order_${updatedUser.id}`, 'true');
      if (updatedUser.email) {
        localStorage.setItem(`verified_order_${updatedUser.email}`, 'true');
      }
    }
    saveUserSession(updatedUser);
  };

  const useMinutes = (count = 1): boolean => {
    // Read fresh user instance from userRef / storage to guarantee zero stale closure loss across multiple clip renders
    let currentUser = userRef.current || user;
    if (!currentUser) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) currentUser = JSON.parse(saved);
      } catch (e) {}
    }
    if (!currentUser) return true; // guest preview allowed
    if ((currentUser.minutes || 0) <= 0) return false;
    const toDeduct = Math.min(currentUser.minutes || 0, count);
    const rawRemaining = Math.max(0, (currentUser.minutes || 0) - toDeduct);
    // Keep exact precision down to 2 decimal places (or 4 decimal places)
    const remaining = Math.max(0, Math.round(rawRemaining * 100) / 100);

    const updatedUser: User = {
      ...currentUser,
      minutes: remaining,
      credits: remaining
    };
    saveUserSession(updatedUser);
    return true;
  };

  const useCredit = (count = 1): boolean => {
    return useMinutes(count);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && (!!user.isGoogle || (!!user.email && user.email !== 'creator@viralclip.ai')),
        isLoading,
        login,
        register,
        loginWithGoogle,
        logout,
        upgradePlan,
        useCredit,
        useMinutes
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
