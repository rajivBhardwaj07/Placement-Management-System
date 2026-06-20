import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME_BY_ROLE } from '../../routes/ProtectedRoute.jsx';
import { ErrorBox } from '../../components/common.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome, ${user.name}`);
      navigate(HOME_BY_ROLE[user.role] || '/');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Sign in to Placement Cell">
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link to="/register" className="text-brand-600 hover:underline">Create account</Link>
        <Link to="/forgot-password" className="text-gray-500 hover:underline">Forgot password?</Link>
      </div>
      <div className="mt-6 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
        <p className="font-medium">Demo logins (after seeding):</p>
        <p>Admin: admin@placement.local / Admin@123</p>
        <p>Company: hr@acme.com / Company@123</p>
        <p>Student: student1@college.edu / Student@123</p>
      </div>
    </AuthShell>
  );
}

export function AuthShell({ title, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-50 to-white p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-center text-xl font-bold text-gray-800">{title}</h1>
        {children}
      </div>
    </div>
  );
}
