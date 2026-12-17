import { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Layers,
  Database,
} from 'lucide-react';
import api from './services/api.js';

export default function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const checkHealth = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/health');
      setHealth(response.data);
    } catch (err) {
      setHealth(null);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to reach the JobTrack Express API.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-[#0f172a] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">JobTrack</h1>
              <p className="text-xs text-slate-400">
                Full-Stack Job Application Tracker
              </p>
            </div>
          </div>
          <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-indigo-300 ring-1 ring-slate-700">
            Phase 1: Project Setup
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Workspace &amp; Server Connectivity
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verifying communication between the React + Vite frontend and the
            Node.js + Express backend.
          </p>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Backend Health Check
                </h3>
                <p className="text-xs text-slate-500">
                  Endpoint: <code className="font-mono">GET /api/health</code>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={checkHealth}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              {loading ? 'Checking...' : 'Re-check API'}
            </button>
          </div>

          <div className="mt-5">
            {loading && (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                Connecting to Express server...
              </div>
            )}

            {!loading && error && (
              <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-medium">Backend connection failed</p>
                  <p className="mt-0.5 text-xs text-rose-700">{error}</p>
                </div>
              </div>
            )}

            {!loading && health && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-medium">{health.message}</p>
                    <p className="mt-0.5 text-xs text-emerald-700">
                      Environment: {health.environment} &bull; Checked at{' '}
                      {new Date(health.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>

                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                  {JSON.stringify(health, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Layers className="h-4 w-4 text-indigo-600" />
              Frontend (client/)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              React, Vite, Tailwind CSS, React Router, Axios, Lucide icons, and
              Recharts ready.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Server className="h-4 w-4 text-indigo-600" />
              Backend (server/)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Node.js + Express REST API with CORS, JSON parsing, and
              centralized error middleware.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Database className="h-4 w-4 text-slate-400" />
              Database (Phase 2)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              MongoDB Atlas &amp; Mongoose Application schema will be connected
              in Phase 2.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
