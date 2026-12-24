import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Auth() {
  const { signIn, signUp, signInWithGoogle, resetPassword, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [mode, setMode] = useState('login'); // login | register | reset
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res?.role === 'admin') navigate('/admin');
        else navigate(redirectTo);
      } else if (mode === 'register') {
        await signUp({ name, email, password, phone });
        navigate(redirectTo);
      } else {
        await resetPassword(email);
        setInfo('Password reset link sent. Please check your inbox.');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate(redirectTo);
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center">
          <img
            src="/images/brand/logo.png"
            alt="Blackman Kids Collection"
            className="w-20 h-20 object-contain mx-auto mb-3 rounded-xl"
          />
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Blackman Kids Collection · Kampala
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="text-xs bg-sky-50 border border-sky-200 text-sky-900 rounded-lg p-3 leading-relaxed">
            <strong>Demo Mode:</strong> Firebase keys are not set yet. Sign in with any email to
            test customer features, or use <code>admin@blackmankidscollection.com</code> to test the
            Admin Panel.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="parent@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="relative text-center">
              <div className="border-t border-slate-200" />
              <span className="bg-white px-3 text-xs text-slate-400 relative -top-2.5">or</span>
            </div>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <span>Continue with Google</span>
            </button>
          </>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
          {mode === 'login' ? (
            <>
              <button onClick={() => setMode('reset')} className="hover:text-sky-600">
                Forgot password?
              </button>
              <button onClick={() => setMode('register')} className="font-semibold text-sky-600 hover:underline">
                Create account
              </button>
            </>
          ) : (
            <button onClick={() => setMode('login')} className="font-semibold text-sky-600 hover:underline mx-auto">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
