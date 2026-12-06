import React, { useEffect, useState } from 'react';
import type { Page } from '../types';
import { Icons } from './Icons';
import { getNotifications, getSettings } from '../services/api';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  activeCallCount?: number;
}

const navItems: { id: Page; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard',       label: 'Dashboard',             icon: Icons.Overview },
  { id: 'live-calls',      label: 'Live Call Monitor',      icon: Icons.Phone },
  { id: 'history',         label: 'Call History',           icon: Icons.History },
  { id: 'contacts',        label: 'Contacts',               icon: Icons.Contacts },
  { id: 'availability',    label: 'My Number & Modes',      icon: Icons.Activity },
  { id: 'personality',     label: 'AI Greeting & Voice',    icon: Icons.Assistant },
  { id: 'memory',          label: 'Personal Knowledge',     icon: Icons.Memory },
  { id: 'tasks-reminders', label: 'Tasks & Follow-ups',     icon: Icons.Tasks },
  { id: 'notifications',   label: 'Call Alerts',            icon: Icons.Reminders },
  { id: 'telephony',       label: 'Telephony & Webhooks',   icon: Icons.Cpu },
];

export default function Sidebar({ currentPage, onNavigate, activeCallCount = 0 }: SidebarProps) {
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [ownerPhone, setOwnerPhone] = useState('+91 9876543210');
  const [currentMode, setCurrentMode] = useState('Meeting Mode');
  const [autoAnswer, setAutoAnswer] = useState(true);

  useEffect(() => {
    getNotifications()
      .then((data) => {
        if (Array.isArray(data)) {
          setUnreadNotifications(data.filter((n) => !n.is_read).length);
        }
      })
      .catch(() => {});

    getSettings()
      .then((s) => {
        if (s.owner_phone_number) setOwnerPhone(s.owner_phone_number);
        if (s.current_mode) setCurrentMode(s.current_mode);
        if (s.auto_answer_enabled !== undefined) setAutoAnswer(s.auto_answer_enabled === 'true');
      })
      .catch(() => {});
  }, [currentPage]);

  return (
    <aside className="w-64 min-h-screen bg-[#0f172a] border-r border-slate-800 flex flex-col justify-between select-none z-20">
      <div>
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
              A
            </div>
            <div>
              <h1 className="font-bold text-white text-sm leading-tight">
                Aditya AI
              </h1>
              <p className="text-xs text-cyan-400 font-medium">
                Call Assistant
              </p>
            </div>
          </div>
        </div>

        {/* Aditya's Registered Phone Card in Sidebar */}
        <div className="mx-3 mt-3 p-3 rounded-lg bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wide">
            Aditya's Number
          </div>
          <div className="text-sm font-semibold text-white mt-0.5">
            {ownerPhone}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-1 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI Auto-Answer Active
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="px-3 py-3 overflow-y-auto">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = currentPage === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.id === 'live-calls' && activeCallCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold text-xs animate-pulse">
                      {activeCallCount} Live
                    </span>
                  )}

                  {item.id === 'notifications' && unreadNotifications > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-black font-bold text-xs">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Clean Status Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/50">
        <div className="px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs space-y-1">
          <div className="flex justify-between text-slate-300 font-medium">
            <span>Status:</span>
            <span className="text-amber-400 font-semibold">{currentMode}</span>
          </div>
          <div className="flex justify-between text-slate-400 text-[11px]">
            <span>Auto-Answer:</span>
            <span className={autoAnswer ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
              {autoAnswer ? 'Enabled' : 'Off'}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
