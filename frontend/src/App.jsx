import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HRLogin from "./pages/HRLogin";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import EmployeeLanding from "./pages/EmployeeLanding";
import OnboardingForm from "./pages/OnboardingForm";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HRLogin />} />
        <Route path="/login" element={<HRLogin />} />
        <Route path="/register" element={<Register />} />
  <Route path="/onboarding" element={<OnboardingForm />} />
  <Route path="/employee-home" element={<EmployeeLanding />} />
        <Route path="/dashboard/*" element={<Dashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
