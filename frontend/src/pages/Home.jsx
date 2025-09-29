import React, { useEffect, useState } from 'react';
import './Home.css';

export default function Home(){
	const [pendingCount, setPendingCount] = useState(null);
	const [acceptedCount, setAcceptedCount] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');

	useEffect(()=>{
		const token = localStorage.getItem('token');
		if (!token) { setError('Not authenticated'); setLoading(false); return; }
		const headers = { Authorization: `Bearer ${token}` };
		const fetchCounts = async ()=>{
			setLoading(true);
			try{
				const [pRes, aRes] = await Promise.all([
					fetch('http://localhost:4000/api/hr/approvals/pending', { headers }),
					fetch('http://localhost:4000/api/hr/approvals/accepted', { headers })
				]);
				if (!pRes.ok || !aRes.ok) {
					setError('Failed to load counts (unauthorized or server error)');
					setPendingCount(0); setAcceptedCount(0);
					setLoading(false);
					return;
				}
				const pJson = await pRes.json();
				const aJson = await aRes.json();
				setPendingCount(Array.isArray(pJson)?pJson.length:0);
				setAcceptedCount(Array.isArray(aJson)?aJson.length:0);
			}catch(err){
				console.error('count fetch error', err); setError('Server error');
			}finally{ setLoading(false); }
		};
		fetchCounts();
	},[]);

		const rawName = localStorage.getItem('userName') || localStorage.getItem('hrEmail') || 'User';
		const role = localStorage.getItem('role');
		let profileName = rawName;
		if (role === 'hr') {
			// ensure we don't double-prefix
			if (!/^\s*HR\s+/i.test(profileName)) profileName = `HR ${profileName}`;
		}
	const storedPhoto = localStorage.getItem('userPhoto');
	const profilePhoto = storedPhoto && storedPhoto.length ? storedPhoto : '/hr-logo.png'; // storedPhoto like '/uploads/filename'

	return (
		<div className="hr-home">
			<header className="home-header">
				<div className="header-left">
					<div className="welcome">Welcome, <strong>{profileName}</strong></div>
				</div>
				<div className="profile-area">
					<img src={profilePhoto} alt="profile" className="profile-photo" />
					<div className="profile-dropdown">
						<a href="/settings">Settings</a>
						<a href="#" onClick={()=>{ localStorage.removeItem('token'); localStorage.removeItem('userPhoto'); window.location.href='/login'; }}>Logout</a>
					</div>
				</div>
			</header>

			<main className="home-main">
				<div className="stats">
					<div className="stat-card">
						<div className="stat-title">Pending Approvals</div>
						<div className="stat-value">{loading? '...' : (pendingCount ?? 0)}</div>
					</div>
					<div className="stat-card green">
						<div className="stat-title">Accepted</div>
						<div className="stat-value">{loading? '...' : (acceptedCount ?? 0)}</div>
					</div>
				</div>

				

				{error && <div className="error">{error}</div>}
			</main>
		</div>
	);
}