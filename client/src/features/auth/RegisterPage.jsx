import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME_BY_ROLE } from '../../routes/ProtectedRoute.jsx';
import { ErrorBox } from '../../components/common.jsx';
import { AuthShell } from './LoginPage.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', companyName: '', batch: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, role: form.role };
      if (form.role === 'company') payload.companyName = form.companyName;
      if (form.role === 'student' && form.batch) payload.batch = Number(form.batch);
      const user = await register(payload);
      toast.success('Account created');
      navigate(HOME_BY_ROLE[user.role] || '/');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create your account">
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label className="label">I am a</label>
          <select className="input" value={form.role} onChange={set('role')}>
            <option value="student">Student</option>
            <option value="company">Company / Recruiter</option>
          </select>
        </div>
        <div>
          <label className="label">{form.role === 'company' ? 'Contact name' : 'Full name'}</label>
          <input className="input" value={form.name} onChange={set('name')} required />
        </div>
        {form.role === 'company' && (
          <div>
            <label className="label">Company name</label>
            <input className="input" value={form.companyName} onChange={set('companyName')} required />
          </div>
        )}
        {form.role === 'student' && (
          <div>
            <label className="label">Graduation year</label>
            <input className="input" type="number" value={form.batch} onChange={set('batch')} placeholder="2026" />
          </div>
        )}
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={form.email} onChange={set('email')} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" value={form.password} onChange={set('password')} required minLength={6} />
        </div>
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-500">
        Already have an account? <Link to="/login" className="text-brand-600 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
