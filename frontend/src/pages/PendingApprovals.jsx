import React, { useEffect, useState } from "react";
import "./PendingApprovals.css";

export default function PendingApprovals() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    loadPending();
  }, []);

  const loadPending = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        "http://localhost:4000/api/hr/approvals/pending",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      if (!res.ok) throw new Error("Unauthorized or server error");
      const data = await res.json();
      setPending(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load pending approvals:", err);
      setPending([]);
    } finally {
      setLoading(false);
    }
  };

  const postAction = async (index, action) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${action.toUpperCase()} this record?`
    );
    if (!confirmed) return;
    try {
      const res = await fetch(
        `http://localhost:4000/api/hr/approvals/${index}/${action}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      let body = {};
      try {
        body = await res.json();
      } catch (e) {}
      if (!res.ok) {
        console.error("Action failed", { status: res.status, body });
        window.alert(
          `Action failed: ${body.message || res.statusText || "Server error"}`
        );
        return;
      }
      // refresh list after action
      await loadPending();
    } catch (err) {
      console.error("postAction error:", err);
      window.alert("Action failed. See console for details.");
    }
  };

  const renderRowSummary = (row) => {
    const name =
      row.name ||
      `${row.firstName || row.first_name || ""} ${
        row.lastName || row.last_name || ""
      }`.trim();
    return (
      <div>
        <div className="pending-name">
          {name || row.employeeCode || "Unknown"}
        </div>
        <div className="pending-email">
          {row.email || row.employeeCode || row.phone || ""}
        </div>
      </div>
    );
  };

  return (
    <div className="pending-container">
      <div className="pending-header">
        <h2>Pending Approvals</h2>
        <button onClick={loadPending}>Refresh</button>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <div>
          {pending.length === 0 && <div>No pending approvals.</div>}
          <ul className="pending-list">
            {pending.map((p, idx) => (
              <li key={idx} className="pending-item">
                <div className="pending-summary">
                  <div>{renderRowSummary(p)}</div>
                  <div style={{ textAlign: "right" }}>
                    <div className="pending-status">
                      {p.status || "Pending"}
                    </div>
                    <div className="pending-buttons">
                      <button onClick={() => postAction(idx, "accept")}>
                        Accept
                      </button>
                      <button onClick={() => postAction(idx, "ignore")}>
                        Ignore
                      </button>
                      <button
                        onClick={() =>
                          setExpanded((s) => ({ ...s, [idx]: !s[idx] }))
                        }
                      >
                        {expanded[idx] ? "Hide details" : "Details"}
                      </button>
                    </div>
                  </div>
                </div>

                {expanded[idx] && (
                  <div className="pending-details">
                    {Object.keys(p).map((key) => (
                      <div key={key}>
                        <strong>{key}:</strong> {String(p[key] ?? "")}
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
