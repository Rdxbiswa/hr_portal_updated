import React from "react";
import { Link, Routes, Route, useNavigate } from "react-router-dom";
import Home from "./Home";
import PendingApprovals from "./PendingApprovals";
import AcceptedApprovals from "./AcceptedApprovals";
import Settings from "./Settings";
import OnboardingForm from "./OnboardingForm";
import "./Dashboard.css";

export default function Dashboard() {
  const navigate = useNavigate();
  const hrEmail = localStorage.getItem("hrEmail");

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <div className="sidebar">
        <div>
          <h3>HR Portal</h3>
          <nav>
            <Link to="home">Home</Link>
            <Link to="pending">Pending Approvals</Link>
            <Link to="accepted">Accepted Approvals</Link>
            <Link to="onboarding">Onboarding Form</Link>
          </nav>
        </div>
        <div>
          <Link to="settings" className="settings-link">
            Settings
          </Link>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {/* Main */}
      <div className="main">
        <div className="main-header">
          <h2>Welcome to HR Portal</h2>
          <span className="header-email">{hrEmail}</span>
        </div>
        <div className="main-content">
          <Routes>
            <Route path="home" element={<Home />} />
            <Route path="pending" element={<PendingApprovals />} />
            <Route path="accepted" element={<AcceptedApprovals />} />
            <Route path="settings" element={<Settings />} />
            <Route path="onboarding" element={<OnboardingForm />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
