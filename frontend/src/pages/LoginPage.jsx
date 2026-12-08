import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '' };

// Where each role goes after login
function homeFor(role) {
  return role === 'agent' ? '/agent' : '/my-parcels';
}

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Already logged in -> skip the login page
  if (token) {
    return <Navigate to={homeFor(role)} replace />;
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const isLogin = mode === 'login';
    const body = isLogin ? { email: form.email, password: form.password } : form;

    try {
      const res = await fetch(`${API_URL}/auth/${isLogin ? 'login' : 'register'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.errors ? data.errors.join(', ') : data.message);
        return;
      }

      if (isLogin) {
        login(data.token, data.customer);
        navigate(homeFor(data.customer.role));
      } else {
        setSuccess('Registration successful. Please log in.');
        setMode('login');
        setForm({ ...EMPTY_FORM, email: form.email });
      }
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page auth-page">
      <h1>{mode === 'login' ? 'Login' : 'Create an account'}</h1>

      <form className="form" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <label>
              Name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={handleChange} />
            </label>
          </>
        )}

        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} required />
        </label>

        {error && <p className="message error">{error}</p>}
        {success && <p className="message success">{success}</p>}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}
        </button>
      </form>

      <p className="switch-mode">
        {mode === 'login' ? (
          <>
            New customer?{' '}
            <button type="button" className="link-button" onClick={() => switchMode('register')}>
              Register here
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button type="button" className="link-button" onClick={() => switchMode('login')}>
              Login
            </button>
          </>
        )}
      </p>
    </section>
  );
}

export default LoginPage;
