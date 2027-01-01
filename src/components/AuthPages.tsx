import { useState, type FormEvent } from 'react';
import { Link, useRouter } from './RouterContext.tsx';
import {
  registerWithEmail,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase.ts';
import { BrandMark } from './PublicLayout.tsx';
import { PRODUCT_NAME } from '../lib/constants.ts';

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Try again or reset your password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a password with at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/password sign-in is not yet enabled in Firebase Console. Please continue with Google Sign-In below.';
  }
  return 'Could not complete authentication. Please try again.';
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { navigate } = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (resetMode) {
        await resetPassword(email);
        setMessage({ type: 'ok', text: 'Password reset link sent to your email address.' });
      } else if (mode === 'register') {
        await registerWithEmail(email, password, fullName);
        navigate('/app', { replace: true });
      } else {
        await signInWithEmail(email, password);
        navigate('/app', { replace: true });
      }
    } catch (err) {
      setMessage({ type: 'err', text: friendlyAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await signInWithGoogle();
      navigate('/app', { replace: true });
    } catch (err) {
      setMessage({ type: 'err', text: friendlyAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#EAF6FE]/90 rounded-xl border border-[#9FD0E8] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 font-[Manrope] text-lg font-extrabold text-[#102A43]">
            <BrandMark className="w-7 h-7" />
            <span>{PRODUCT_NAME}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#102A43]">
            {resetMode
              ? 'Reset your password'
              : mode === 'register'
                ? 'Start your 14-day free trial'
                : 'Sign in to watchmypool.com'}
          </h1>
          <p className="text-xs text-[#62758A]">
            {resetMode
              ? 'Enter your email and we will send reset instructions.'
              : mode === 'register'
                ? 'Up to 5 active pools included. No credit card required.'
                : 'Access your customers, pools, and service reports.'}
          </p>
        </div>

        {message && (
          <div
            className={`px-4 py-3 rounded-lg text-xs font-medium ${
              message.type === 'ok'
                ? 'bg-[#16A36A]/10 text-[#106B46] border border-[#16A36A]/30'
                : 'bg-[#D94848]/10 text-[#A82A2A] border border-[#D94848]/30'
            }`}
          >
            {message.text}
          </div>
        )}

        {!resetMode && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#102A43] bg-[#EAF6FE]/90 hover:bg-[#D3EEFC]/75 border border-[#9FD0E8] rounded-lg transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.4H12v4.6h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.9-5H1v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.1 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1a12 12 0 0 0 0 10.8l4.1-3.1Z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1 6.6l4.1 3.1c1-2.9 3.7-5 6.9-5Z" />
              </svg>
              Continue with Google
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#9FD0E8]" />
              <span className="shrink-0 mx-3 text-xs text-[#62758A]">or with email</span>
              <div className="flex-grow border-t border-[#9FD0E8]" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!resetMode && mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#102A43] mb-1">
                Full name
              </label>
              <input
                id="auth-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
                placeholder="Jordan Taylor"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#102A43] mb-1">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
              placeholder="you@example.com"
            />
          </div>
          {!resetMode && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#102A43]">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setMessage(null);
                    }}
                    className="text-xs font-medium text-[#147DCE] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#9FD0E8] rounded-lg focus:border-[#147DCE]"
                placeholder="Minimum 6 characters"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#147DCE] hover:bg-[#0F67AC] disabled:opacity-60 rounded-lg transition-colors"
          >
            {busy
              ? 'Please wait...'
              : resetMode
                ? 'Send reset link'
                : mode === 'register'
                  ? 'Create free account'
                  : 'Sign in'}
          </button>
        </form>

        <div className="text-center text-xs text-[#62758A]">
          {resetMode ? (
            <button
              type="button"
              onClick={() => {
                setResetMode(false);
                setMessage(null);
              }}
              className="font-semibold text-[#147DCE] hover:underline"
            >
              Back to sign in
            </button>
          ) : mode === 'register' ? (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#147DCE] hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to watchmypool.com?{' '}
              <Link to="/register" className="font-semibold text-[#147DCE] hover:underline">
                Start your free trial
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
