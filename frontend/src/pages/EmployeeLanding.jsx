import React from 'react';
import { useNavigate } from 'react-router-dom';
import './EmployeeLanding.css';

export default function EmployeeLanding() {
  const navigate = useNavigate();
  const userPhoto = typeof window !== 'undefined' ? localStorage.getItem('userPhoto') : null;
  const userName = typeof window !== 'undefined' ? localStorage.getItem('userName') : null;

  const handleLogout = () => {
  // clear auth/local info used by the app
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('userPhoto');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
  // redirect to the app's login route
  navigate('/login');
  };

  return (
    <div className="employee-landing">
      <button className="logout-top-right" onClick={handleLogout}>Logout</button>
      <div className="landing-card">
        <img src={userPhoto || '/hr-logo.png'} alt="Employee Logo" className="company-logo" />
        <h2>Welcome{userName ? `, ${userName}` : ''}</h2>
        <p>Please submit your onboarding form to complete your registration.</p>
        <div className="landing-actions">
          <a className="submit-btn" href="/onboarding">Submit your form</a>
        </div>
      </div>
    </div>
  );
}
