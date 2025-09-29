import React, { useEffect, useState } from "react";
import "./AcceptedApprovals.css";

export default function AcceptedApprovals() {
  const [accepted, setAccepted] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadAccepted = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:4000/api/hr/approvals/accepted", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (!res.ok) throw new Error('Unauthorized or server error');
      const data = await res.json();
      setAccepted(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load accepted approvals:', err);
      setAccepted([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccepted(); }, []);

  const handlePreview = async (index) => {
    try {
      const res = await fetch(`http://localhost:4000/api/hr/accepted/${index}/preview`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        alert(`Preview failed: ${body.message || res.statusText}`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      // release the objectURL after some time
      setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
    } catch (err) {
      console.error('Preview error', err);
      alert('Could not open preview');
    }
  };

  const handleSend = async (index) => {
    try {
      if (!window.confirm('Send appointment letter to this candidate?')) return;
      const row = accepted[index] || {};
      // try many common email field names that might come from onboarding form
      const possible = [
        'email','Email','e-mail','E-mail','candidateEmail','candidate_email','personalEmail','personal_email','personalMailId','personalMailID','personal_mail','personalMail','to','contactEmail'
      ];
      const inferredEmail = possible.map(k => row[k]).find(v => v && typeof v === 'string' && /\S+@\S+\.\S+/.test(v));
      if (!inferredEmail) {
        alert('No recipient email found on this record. Please update the candidate email in the accepted record before sending.');
        return;
      }
      const toAddr = inferredEmail;

      const payload = {
        to: toAddr,
        cc: row.cc || row.CC || undefined,
        bcc: row.bcc || row.BCC || undefined,
        subject: `Appointment Letter - ${row.companyName || ''}`,
        text: `Dear ${row.name || ''},\n\nPlease find attached your appointment letter.`
      };

      const res = await fetch(`http://localhost:4000/api/hr/accepted/${index}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify(payload)
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(`Send failed: ${body.message || res.statusText}`);
        return;
      }
      alert('Email sent');
    } catch (err) {
      console.error('Send error', err);
      alert('Send failed (see console)');
    }
  };

  return (
    <div className="accepted-container">
      <div className="accepted-header">
        <h2>Accepted Approvals</h2>
        <button className="refresh-btn" onClick={loadAccepted}>
          Refresh
        </button>
      </div>
      {loading ? <div>Loading...</div> : (
        <ul className="approval-list">
          {accepted.map((a, i) => (
            <li key={i} className="approval-item">
              <div className="approval-left">
                <div className="approval-name">
                  {a.name || `${a.firstName || a.first_name || ''} ${a.lastName || a.last_name || ''}`.trim() || 'Unknown'}
                </div>
                <div className="approval-status">
                  {a.status || 'Accepted'}
                </div>
              </div>
              <div className="approval-actions">
                <button onClick={() => handlePreview(i)}>Preview</button>
                <button onClick={() => handleSend(i)}>Send</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}