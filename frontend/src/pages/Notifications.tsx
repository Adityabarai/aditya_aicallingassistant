import { useState, useEffect } from 'react';
import type { AppNotification } from '../types';
import { getNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification } from '../services/api';
import { Icons } from '../components/Icons';

export default function Notifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = () => {
    setLoading(true);
    setError(null);
    getNotifications()
      .then((data) => {
        if (Array.isArray(data)) setNotifications(data);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load notifications');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await markNotificationRead(id);
      loadNotifications();
    } catch (err: any) {
      setError(err?.message || 'Failed to mark notification as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      loadNotifications();
    } catch (err: any) {
      setError(err?.message || 'Failed to mark all read');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      await deleteNotification(id);
      loadNotifications();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete notification');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>NOTIFICATION REGISTER // URGENT CALL DISPATCHES</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            CALL <span className="text-[#00f0ff] text-cyan-glow">NOTIFICATIONS</span>
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleMarkAllRead}
            disabled={notifications.length === 0}
            className="hud-panel px-4 py-1.5 font-mono-tech text-xs text-cyan-300 hover:text-white hover:bg-[#00f0ff]/10 transition-all border-[#00f0ff]/30 disabled:opacity-40"
          >
            MARK ALL AS READ
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
          ⚠️ {error}
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {loading && notifications.length === 0 ? (
          <div className="hud-panel p-16 text-center text-cyan-400 font-mono-tech text-xs border-[#00f0ff]/15 animate-pulse">
            // LOADING NOTIFICATIONS...
          </div>
        ) : notifications.length === 0 ? (
          <div className="hud-panel p-16 text-center text-slate-500 font-mono-tech text-xs border-[#00f0ff]/15">
            // NO ACTIVE NOTIFICATIONS. ALL INCOMING CALLS ACKNOWLEDGED.
          </div>
        ) : (
          notifications.map((n) => {
            const isUrgent = n.urgency === 'urgent';
            return (
              <div
                key={n.id}
                className={`hud-panel p-4.5 border transition-all flex items-start justify-between gap-4 ${
                  !n.is_read
                    ? isUrgent
                      ? 'border-rose-500/60 bg-rose-950/20 shadow-[0_0_20px_rgba(244,63,94,0.15)]'
                      : 'border-[#00f0ff]/40 bg-[#00f0ff]/5'
                    : 'border-white/10 opacity-70'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border ${
                      isUrgent
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                        : 'bg-[#00f0ff]/20 border-[#00f0ff]/50 text-[#00f0ff]'
                    }`}
                  >
                    {isUrgent ? <Icons.AlertTriangle className="w-5 h-5" /> : <Icons.Reminders className="w-5 h-5" />}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-rajdhani font-bold text-base text-slate-100">{n.title}</h4>
                      <span
                        className={`text-[9px] font-mono-tech font-bold uppercase px-1.5 py-0.2 rounded border ${
                          isUrgent ? 'bg-rose-500 text-white' : 'bg-[#00f0ff]/20 text-[#00f0ff] border-[#00f0ff]/40'
                        }`}
                      >
                        {n.urgency}
                      </span>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]" />
                      )}
                    </div>

                    <p className="font-rajdhani text-sm text-slate-300 leading-normal whitespace-pre-wrap">{n.message}</p>

                    <span className="font-mono-tech text-[10px] text-slate-500 block pt-1">
                      DISPATCHED: {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {!n.is_read && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="hud-panel px-3 py-1 font-mono-tech text-xs text-cyan-300 hover:text-white"
                    >
                      READ
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(n.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                    title="Dismiss"
                  >
                    <Icons.Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
