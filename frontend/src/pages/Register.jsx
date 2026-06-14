import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#0f0f0f]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <h1 className="text-5xl font-black tracking-[0.25em] text-[#c0a060] mb-2">CLUTCHD</h1>
          <p className="text-[#555] text-xs tracking-[0.3em] uppercase">Join the Community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text" value={form.username} onChange={set('username')}
            placeholder="Username (letters, numbers, _)" required
            className="w-full bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl px-4 py-3.5 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
          />
          <input
            type="email" value={form.email} onChange={set('email')}
            placeholder="Email" required
            className="w-full bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl px-4 py-3.5 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
          />
          <input
            type="password" value={form.password} onChange={set('password')}
            placeholder="Password (min 6 characters)" required
            className="w-full bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl px-4 py-3.5 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
          />

          {error && <p className="text-red-400 text-sm px-1">{error}</p>}

          <button
            type="submit" disabled={loading}
            className="w-full py-3.5 bg-[#c0a060] hover:bg-[#d4b878] text-black font-bold rounded-xl text-sm tracking-[0.2em] disabled:opacity-50 transition-colors mt-2"
          >
            {loading ? 'CREATING...' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-[#555]">
          Already on Clutchd?{' '}
          <Link to="/login" className="text-[#c0a060] hover:text-[#d4b878] transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
