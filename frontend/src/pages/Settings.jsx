import React, { useState, useRef, useEffect } from 'react';
import './Settings.css';

export default function Settings(){
	const [profile, setProfile] = useState({ name: '', email: '' });
	const [editing, setEditing] = useState(false);
	const [message, setMessage] = useState('');

	// Scanner state
	const videoRef = useRef(null);
	const [scanning, setScanning] = useState(false);
	const [scanResult, setScanResult] = useState('');
	const [cameraError, setCameraError] = useState('');

	useEffect(()=>{
		// prefill from localStorage if present
		const storedEmail = localStorage.getItem('userEmail');
		const storedName = localStorage.getItem('userName');
		setProfile({ name: storedName || '', email: storedEmail || '' });
	},[]);

	const saveProfile = (e) => {
		e.preventDefault();
		// simple local save - extend to API call if needed
		localStorage.setItem('userName', profile.name);
		localStorage.setItem('userEmail', profile.email);
		setEditing(false);
		setMessage('Profile saved locally');
		setTimeout(()=>setMessage(''),3000);
	};

	// Scanner helpers
	async function startScanner(){
		setCameraError('');
		setScanResult('');
		setScanning(true);
		try{
			const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
			videoRef.current.srcObject = stream;
			await videoRef.current.play();

			// Use BarcodeDetector if available (modern browsers), otherwise simple placeholder
			if ('BarcodeDetector' in window) {
				const detector = new BarcodeDetector({ formats: ['qr_code'] });
				const loop = async () => {
					if (!scanning) return;
					try {
						const barcodes = await detector.detect(videoRef.current);
						if (barcodes && barcodes.length) {
							setScanResult(barcodes[0].rawValue || JSON.stringify(barcodes[0]));
							stopScanner();
							return;
						}
					} catch (err) {
						console.warn('BarcodeDetector error', err);
					}
					requestAnimationFrame(loop);
				};
				requestAnimationFrame(loop);
			} else {
				// fallback - capture a frame every 800ms and attempt to decode using a server or show instruction
				setCameraError('BarcodeDetector not supported in this browser. Please use a modern mobile browser (Chrome/Edge) or scan the QR using a dedicated app.');
			}
		} catch (err) {
			console.error('camera error', err);
			setCameraError('Camera access denied or not available.');
			setScanning(false);
		}
	}

	function stopScanner(){
		setScanning(false);
		const v = videoRef.current;
		if (v && v.srcObject) {
			const tracks = v.srcObject.getTracks();
			tracks.forEach(t => t.stop());
			v.srcObject = null;
		}
	}

	return (
		<div className="settings-page">
			<h2>Account Settings</h2>

			<section className="profile-section">
				<h3>Profile</h3>
				{!editing ? (
					<div className="profile-view">
						<div><strong>Name:</strong> {profile.name || '—'}</div>
						<div><strong>Email:</strong> {profile.email || '—'}</div>
						<div className="profile-actions">
							<button onClick={()=>setEditing(true)}>Edit Profile</button>
						</div>
						{message && <div className="msg">{message}</div>}
					</div>
				) : (
					<form className="profile-form" onSubmit={saveProfile}>
						<label>Name <input value={profile.name} onChange={e=>setProfile(p=>({...p, name: e.target.value}))} /></label>
						<label>Email <input value={profile.email} onChange={e=>setProfile(p=>({...p, email: e.target.value}))} /></label>
						<div className="profile-actions">
							<button type="submit">Save</button>
							<button type="button" onClick={()=>setEditing(false)}>Cancel</button>
						</div>
					</form>
				)}
			</section>

			<section className="help-section">
				<h3>Help & Support</h3>
				<div className="help-card">
					<p>If you need assistance, contact HR support:</p>
					<ul>
						<li>Phone: +91 7064081471</li>
						<li>Email: stylishstarbiswa25@gmail.com</li>
					</ul>
					<p>For mobile app issues, please include your device model and OS version.</p>
				</div>
			</section>

			<section className="scanner-section">
				<h3>Mobile Scanner (Scan QR on mobile)</h3>
				<div className="scanner-area">
					{scanning ? (
						<div>
							<video ref={videoRef} className="scanner-video" playsInline muted />
							<div className="scanner-controls">
								<button onClick={stopScanner}>Stop</button>
							</div>
						</div>
					) : (
						<div>
							<p>Use your camera to scan QR codes (recommended on mobile).</p>
							<button onClick={startScanner}>Start Scanner</button>
						</div>
					)}

					{cameraError && <div className="error">{cameraError}</div>}
					{scanResult && <div className="result">Scanned: {scanResult}</div>}
				</div>
			</section>
		</div>
	);
}