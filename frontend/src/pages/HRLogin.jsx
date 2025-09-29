import React, { useState } from 'react';
import './HRLogin.css';

const HRLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('hr');
  const [message, setMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage('Logging in...');
    try {
      const response = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('userEmail', email);
        localStorage.setItem('role', role);
        if (data.name) localStorage.setItem('userName', data.name);
        setMessage('Login successful! Redirecting...');
        setTimeout(() => {
          if (role === 'hr') window.location.href = '/dashboard/home';
          else window.location.href = '/employee-home';
        }, 400);
      } else {
        setMessage(data.message || `Login failed (${response.status})`);
      }
    } catch (error) {
      setMessage('Error: Unable to login. Check server.');
    }
  };

  return (
    <div className="hr-login-container">
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="form-group">
          <label>Login as</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="hr">HR</option>
            <option value="employee">Employee</option>
          </select>
        </div>
        <button type="submit">Login</button>
      </form>
      <p>{message}</p>
      <div className="small-link">New user? <a href="/register">Register</a></div>
    </div>
  );
};

export default HRLogin;
