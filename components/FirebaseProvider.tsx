'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logOut: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  signingIn: false,
  authError: null,
  signInWithGoogle: async () => null,
  logOut: async () => {},
  clearAuthError: () => {},
});

export function useFirebaseAuth() {
  return useContext(FirebaseContext);
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Duo Link boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-hex-canvas flex items-center justify-center p-6">
          <div className="hud-edge glass-panel rounded-lg p-6 max-w-md w-full flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-sm bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-300 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <h2 className="font-display uppercase text-headline-panel text-ink-primary">
                  Something interrupted sync
                </h2>
                <p className="font-body text-body-sm text-ink-muted">
                  Your local session is safe. Reload to reconnect cleanly.
                </p>
              </div>
            </div>
            <p className="font-mono text-mono-sm text-ink-secondary bg-glass-input border border-glass-border rounded-sm p-3 break-words">
              {this.state.message.slice(0, 260)}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2 font-body text-label-md hover:opacity-95 transition-opacity"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Try again</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before finishing. Try again whenever you are ready.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google sign-in popup. Please allow popups for this site.');
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to complete Google sign-in right now.'
        );
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AppErrorBoundary>
      <FirebaseContext.Provider
        value={{
          user,
          authReady,
          signingIn,
          authError,
          signInWithGoogle,
          logOut,
          clearAuthError,
        }}
      >
        {children}
      </FirebaseContext.Provider>
    </AppErrorBoundary>
  );
}
