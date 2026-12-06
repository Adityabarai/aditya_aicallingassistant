import './App.css';
import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LiveCalls from './pages/LiveCalls';
import CallHistory from './pages/CallHistory';
import Contacts from './pages/Contacts';
import Memory from './pages/Memory';
import TasksReminders from './pages/TasksReminders';
import Notifications from './pages/Notifications';
import AvailabilitySettings from './pages/AvailabilitySettings';
import AIPersonalitySettings from './pages/AIPersonalitySettings';
import TelephonySettings from './pages/TelephonySettings';
import type { Page } from './types';
import { getLiveCalls, getSettings } from './services/api';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [timeStr, setTimeStr] = useState<string>('');
  const [liveCallsCount, setLiveCallsCount] = useState(0);
  const [ownerPhone, setOwnerPhone] = useState('+91 9876543210');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('en-US', {
          hour12: true,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const checkLive = () => {
      getLiveCalls()
        .then((data) => {
          if (Array.isArray(data)) setLiveCallsCount(data.length);
        })
        .catch(() => {});
    };
    checkLive();
    const interval = setInterval(checkLive, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    getSettings()
      .then((s) => {
        if (s.owner_phone_number) setOwnerPhone(s.owner_phone_number);
      })
      .catch(() => {});
  }, [page]);

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard onNavigate={setPage} />;
      case 'live-calls':
        return <LiveCalls />;
      case 'history':
        return <CallHistory />;
      case 'contacts':
        return <Contacts />;
      case 'memory':
        return <Memory />;
      case 'tasks-reminders':
        return <TasksReminders />;
      case 'notifications':
        return <Notifications />;
      case 'availability':
        return <AvailabilitySettings />;
      case 'personality':
        return <AIPersonalitySettings />;
      case 'telephony':
        return <TelephonySettings />;
      default:
        return <Dashboard onNavigate={setPage} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-slate-100 selection:bg-cyan-500 selection:text-black">
      {/* Sidebar Navigation */}
      <Sidebar currentPage={page} onNavigate={setPage} activeCallCount={liveCallsCount} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Header */}
        <header className="sticky top-0 z-10 bg-[#0f172a] border-b border-slate-800 px-6 py-3 flex items-center justify-between">
          {/* Left: System Status & Aditya Number */}
          <div className="flex items-center gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                liveCallsCount > 0
                  ? 'bg-rose-500 animate-ping'
                  : 'bg-emerald-400'
              }`}
            />
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-white">
                {liveCallsCount > 0 ? 'Active Call In Progress' : 'System Ready'}
              </span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">
                Number: <strong className="text-cyan-400">{ownerPhone}</strong>
              </span>
            </div>
          </div>

          {/* Right: Actions & Clock */}
          <div className="flex items-center gap-3">
            {liveCallsCount > 0 && (
              <button
                onClick={() => setPage('live-calls')}
                className="text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white px-3 py-1.5 rounded-lg animate-pulse"
              >
                View Live Call ({liveCallsCount})
              </button>
            )}

            <div className="text-xs font-medium text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60">
              {timeStr || '00:00:00'}
            </div>
          </div>
        </header>

        {/* Dynamic Page Screen */}
        <div className="flex-1 overflow-y-auto">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
