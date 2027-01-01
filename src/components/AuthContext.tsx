import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, authFetch, logOut } from '../lib/firebase.ts';
import type { Profile, Subscription } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  subscription: Subscription | null;
  loading: boolean;
  emailConfigured: boolean;
  stripeConfigured: boolean;
  refreshAccount: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  subscription: null,
  loading: true,
  emailConfigured: false,
  stripeConfigured: false,
  refreshAccount: async () => {},
  signOutUser: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchAccount = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setSubscription(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile ?? null);
        setSubscription(data.subscription ?? null);
        setStripeConfigured(Boolean(data.subscription?.stripeConfigured));
        setEmailConfigured(Boolean(data.subscription?.emailConfigured));
      }
    } catch (err) {
      console.error('Failed to fetch account profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      fetchAccount(u);
    });
    return () => unsubscribe();
  }, [fetchAccount]);

  const refreshAccount = useCallback(async () => {
    await fetchAccount(auth.currentUser);
  }, [fetchAccount]);

  const signOutUser = useCallback(async () => {
    await logOut();
    setUser(null);
    setProfile(null);
    setSubscription(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        subscription,
        loading,
        emailConfigured,
        stripeConfigured,
        refreshAccount,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
