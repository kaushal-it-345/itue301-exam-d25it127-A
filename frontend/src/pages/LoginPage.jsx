import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: { name, email, password, phone },
        });

        if (!res.ok) {
          setError(res.data?.message || 'Registration failed.');
          return;
        }

        setSuccessMsg('Registration successful! You can now sign in.');
        setMode('login');
        setPassword('');
      } else {
        const res = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email, password },
        });

        if (!res.ok) {
          setError(res.data?.message || 'Invalid credentials.');
          return;
        }

        login(res.data.customer, res.data.token);
        const userRole = res.data.customer?.role;
        navigate(userRole === 'agent' ? '/agent' : '/my-parcels');
      }
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card auth-card">
      <h1 className="page-title" style={{ marginBottom: '1rem' }}>
        {mode === 'login' ? 'Sign In to SwiftParcel' : 'Create Customer Account'}
      </h1>

      {token && (
        <div className="alert alert-info">
          Signed in as <strong>{role}</strong>.{' '}
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginLeft: '0.5rem', padding: '0.25rem 0.6rem' }}
            onClick={() => navigate(role === 'agent' ? '/agent' : '/my-parcels')}
          >
            Go to Dashboard
          </button>
        </div>
      )}

      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
          onClick={() => {
            setMode('login');
            setError('');
          }}
        >
          Login
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
          onClick={() => {
            setMode('register');
            setError('');
          }}
        >
          Register
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="phone">
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%' }}
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Login'
              : 'Register'}
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
