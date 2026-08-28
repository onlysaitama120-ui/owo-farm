import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

import { useEffect, useState } from 'react';
import axios from 'axios';

type Account = {
  id: string;
  username: string;
  tokenMask: string;
  status: string;
  enabled: boolean;
};

function Overview() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => {
    axios.get('/accounts').then(res => setAccounts(res.data)).catch(console.error);
  }, []);
  return (
    <div>
      <h2>Overview</h2>
      <p>Total accounts: {accounts.length}</p>
      <ul>
        {accounts.map(a => (
          <li key={a.id}>
            {a.username} – {a.enabled ? 'Enabled' : 'Disabled'} – Status: {a.status}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TokenManagement() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => {
    axios.get('/accounts').then(res => setAccounts(res.data)).catch(console.error);
  }, []);
  return (
    <div>
      <h2>Tokens</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ border: '1px solid #ddd' }}>Username</th>
            <th style={{ border: '1px solid #ddd' }}>Token</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map(a => (
            <tr key={a.id}>
              <td style={{ border: '1px solid #ddd' }}>{a.username}</td>
              <td style={{ border: '1px solid #ddd' }}>{a.tokenMask}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AccountPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => {
    axios.get('/accounts').then(res => setAccounts(res.data)).catch(console.error);
  }, []);
  return (
    <div>
      <h2>Accounts</h2>
      {accounts.map(a => (
        <div key={a.id} style={{ marginBottom: '1rem', padding: '0.5rem', border: '1px solid #ccc' }}>
          <strong>{a.username}</strong> (ID: {a.id})<br />
          Status: {a.status}<br />
          Enabled: {a.enabled ? 'Yes' : 'No'}<br />
          Token: {a.tokenMask}
        </div>
      ))}
    </div>
  );
}

function CommandConfig() {
  return <h2>Command Config – placeholder</h2>;
}
function Logs() {
  return <h2>Logs – placeholder</h2>;
}

export default function App() {
  return (
    <Router>
      <nav style={{ padding: '1rem', borderBottom: '1px solid #ccc' }}>
        <Link to="/" style={{ marginRight: '1rem' }}>Overview</Link>
        <Link to="/tokens" style={{ marginRight: '1rem' }}>Tokens</Link>
        <Link to="/accounts" style={{ marginRight: '1rem' }}>Accounts</Link>
        <Link to="/commands" style={{ marginRight: '1rem' }}>Commands</Link>
        <Link to="/logs">Logs</Link>
      </nav>
      <div style={{ padding: '1rem' }}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/tokens" element={<TokenManagement />} />
          <Route path="/accounts" element={<AccountPage />} />
          <Route path="/commands" element={<CommandConfig />} />
          <Route path="/logs" element={<Logs />} />
        </Routes>
      </div>
    </Router>
  );
}
