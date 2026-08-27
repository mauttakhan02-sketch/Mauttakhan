'use client';

import React, { useState, useEffect } from 'react';
import { toCsv } from '../lib/csv';

export default function AdminPanel({ onClose }) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadResponses = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/rsvp', { credentials: 'include' });
      if (res.status === 401) {
        // Session expired or never set - fall back to the password prompt.
        setAuthed(false);
        return;
      }
      if (!res.ok) throw new Error('Failed to load responses');
      const data = await res.json();
      setResponses(data.rsvps || []);
    } catch (err) {
      setLoadError('Could not load RSVP responses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) loadResponses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthError(data.error || 'Incorrect password.');
        return;
      }
      setAuthed(true);
      setPassword('');
    } catch {
      setAuthError('Could not reach the server. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const deleteResponse = async (id) => {
    const prev = responses;
    setResponses(responses.filter((r) => r.id !== id));
    try {
      const res = await fetch(`/api/rsvp?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
    } catch {
      setResponses(prev); // roll back on failure
      setLoadError('Could not delete that response. Please try again.');
    }
  };

  const clearAll = async () => {
    if (!confirm('Delete all responses? This cannot be undone.')) return;
    const prev = responses;
    setResponses([]);
    try {
      const res = await fetch('/api/rsvp?all=true', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
    } catch {
      setResponses(prev);
      setLoadError('Could not clear responses. Please try again.');
    }
  };

  const exportCSV = () => {
    if (responses.length === 0) return;
    // Fixed: fields are now properly CSV-escaped (quoted/doubled quotes)
    // so a comma, quote, or line break in a guest's message can't corrupt
    // the file or shift columns.
    const csv = toCsv(
      ['Name', 'Guests', 'Attending', 'Message', 'Time'],
      responses.map((r) => [r.name, r.guests, r.attending, r.message || '', r.timestamp])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rsvp-responses.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authed) {
    return (
      <div className="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
          <h2 className="font-serif text-xl text-wedding-primary mb-1">Admin Access</h2>
          <p className="text-sm text-wedding-primary/50 mb-4">Enter the admin password to view RSVP responses.</p>
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              className="input-invitation"
              placeholder="Password"
              aria-label="Admin password"
            />
            {authError && <p className="text-xs text-rose-500">{authError}</p>}
            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={authLoading} className="btn-invitation flex-1 disabled:opacity-60">
                {authLoading ? 'Checking…' : 'Unlock'}
              </button>
              <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-full hover:bg-gray-200 transition">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-serif text-2xl text-wedding-primary">📋 RSVP Responses</h2>
            <p className="text-sm text-wedding-primary/50">{responses.length} total responses</p>
          </div>
          <div className="flex gap-2">
            <button onClick={loadResponses} className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200 transition" aria-label="Refresh responses">
              ↻ Refresh
            </button>
            <button onClick={exportCSV} className="px-4 py-2 bg-wedding-accent/20 text-wedding-primary text-sm rounded-lg hover:bg-wedding-accent/30 transition">
              📥 Export CSV
            </button>
            <button onClick={clearAll} className="px-4 py-2 bg-rose-100 text-rose-600 text-sm rounded-lg hover:bg-rose-200 transition">
              🗑 Clear All
            </button>
            <button onClick={onClose} className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200 transition" aria-label="Close admin panel">
              ✕ Close
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
          {loadError && <p className="text-sm text-rose-500 mb-4">{loadError}</p>}
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading…</div>
          ) : responses.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-lg">No RSVP responses yet</p>
              <p className="text-sm">Responses will appear here when guests submit the form</p>
            </div>
          ) : (
            <div className="space-y-3">
              {responses.map((r) => (
                <div key={r.id} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-serif text-lg text-wedding-primary">{r.name}</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          r.attending === 'yes' ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {r.attending === 'yes' ? '✓ Attending' : '✗ Not Attending'}
                        </span>
                        <span className="text-xs text-gray-400">{r.guests} {r.guests === 1 ? 'guest' : 'guests'}</span>
                      </div>
                      {r.message && <p className="text-sm text-gray-600 mt-1">&ldquo;{r.message}&rdquo;</p>}
                      <p className="text-xs text-gray-400 mt-1">{new Date(r.timestamp).toLocaleString()}</p>
                    </div>
                    <button onClick={() => deleteResponse(r.id)} className="text-gray-400 hover:text-rose-500 transition text-sm ml-4" aria-label={`Delete RSVP from ${r.name}`}>
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
