import React, { useState } from 'react';
import './Register.css';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState('employee');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !confirm) return setMsg('Please fill all fields');
    if (password !== confirm) return setMsg('Passwords do not match');
    setMsg('Registering...');
    try {
      const res = await fetch('http://localhost:4000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role })
      });

      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore non-json */ }

      if (res.ok) {
        setMsg((data && data.message) ? `${data.message}. Redirecting to login...` : 'Registered. Redirecting to login...');
        setTimeout(() => window.location.href = '/login', 800);
        return;
      }

      // non-2xx
      const serverMsg = data && data.message ? data.message : `${res.status} ${res.statusText}`;
      setMsg(`Registration failed: ${serverMsg}`);
    } catch (err) {
      setMsg(`Network error: ${err.message || 'Cannot register'}`);
    }
  };

  return (
    <div className="hr-login-container">
      <h2>Register</h2>
      <form onSubmit={handleSubmit}>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" required />
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" required />
        <input value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Retype Password" type="password" required />
        <div className="form-group">
          <label>Role</label>
          <select value={role} onChange={e => setRole(e.target.value)}>
            <option value="employee">Employee</option>
            <option value="hr">HR</option>
          </select>
        </div>
        <button type="submit">Register</button>
      </form>
      <p>{msg}</p>
      <div className="small-link">Already have an account? <a href="/login">Login</a></div>
    </div>
  );
};

export default Register;
