import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Admin Access Required</h1>
        <p className="text-sm text-slate-600">
          Your account does not have administrator privileges. Sign in with an admin account to
          access the store management console.
        </p>
        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
          In demo mode, sign in with any email containing <code>admin</code> (e.g.{' '}
          <code>admin@blackmankidscollection.com</code>) or <code>sheilah@blackmankidscollection.com</code>.
        </p>
      </div>
    );
  }

  return children;
}
