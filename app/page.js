'use client';
import { useEffect } from 'react';
import { authClient } from '../lib/auth-client.js';

export default function Home() {
  useEffect(() => {
    window.capexSignOut = async () => {
      try { await authClient.signOut(); } finally { location.href = '/auth/sign-in'; }
    };
    if (!document.getElementById('capex-app')) {
      const s = document.createElement('script');
      s.type = 'module';
      s.id = 'capex-app';
      s.src = '/app.mjs?v=5';
      document.body.appendChild(s);
    }
  }, []);
  return (
    <div id="app">
      <p style={{ padding: 24 }}>กำลังโหลด CAPEX Tracker…</p>
    </div>
  );
}
