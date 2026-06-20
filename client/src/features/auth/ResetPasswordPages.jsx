import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/index.js';
import { ErrorBox } from '../../components/common.jsx';
import { AuthShell } from './LoginPage.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await authApi.forgot(email);
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthShell title="Reset your password">
      {sent ? (
        <p className="text-sm text-gray-600">
          If that email exists, a reset link has been sent. In dev, the link is logged to the server console.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <ErrorBox message={error} />
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn-primary w-full">Send reset link</button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="text-brand-600 hover:underline">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await authApi.reset({
        email: params.get('email'),
        token: params.get('token'),
        password,
      });
      toast.success('Password updated — please sign in');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthShell title="Set a new password">
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label className="label">New password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        </div>
        <button className="btn-primary w-full">Update password</button>
      </form>
    </AuthShell>
  );
}
