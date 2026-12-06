import { useState, useEffect } from 'react';
import type { Contact, ContactRelationship } from '../types';
import { getContacts, createContact, updateContact, deleteContact } from '../services/api';
import { Icons } from '../components/Icons';

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [form, setForm] = useState<{
    name: string;
    phone: string;
    email: string;
    relationship: ContactRelationship;
    notes: string;
  }>({
    name: '',
    phone: '',
    email: '',
    relationship: 'General',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const data = await getContacts();
      if (Array.isArray(data)) setContacts(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load contacts');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Full name and phone number are required.');
      return;
    }
    const digits = form.phone.replace(/[^0-9]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('Please enter a valid phone number (7–15 digits).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createContact(form);
      setForm({ name: '', phone: '', email: '', relationship: 'General', notes: '' });
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to register contact');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async (c: Contact) => {
    try {
      await updateContact(c.id, { is_blocked: !c.is_blocked });
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to update contact');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this contact from your directory?')) return;
    try {
      await deleteContact(id);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete contact');
    }
  };

  const relationshipColors: Record<ContactRelationship, string> = {
    VIP: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    Family: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    Work: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    Client: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    Spam: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    General: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>CALLER RECOGNITION DATABASE // COMMS DIRECTORY</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            COMMS <span className="text-[#00f0ff] text-cyan-glow">DIRECTORY</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-2 border-[#00f0ff]/30 text-xs font-mono-tech">
          <span className="text-slate-400">TOTAL IDENTIFIED:</span>
          <span className="text-[#00f0ff] font-bold">{contacts.length}</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
          ⚠️ {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Contact Card */}
        <div className="lg:col-span-5 hud-panel hud-corner p-6 space-y-4 border-[#00f0ff]/25 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[#00f0ff]/15">
            <span className="font-orbitron text-xs font-bold uppercase text-slate-200">
              REGISTER NEW CONTACT
            </span>
            <span className="font-mono-tech text-[10px] text-cyan-400">SUPABASE SYNC</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// FULL NAME *</label>
              <input
                type="text"
                placeholder="e.g. Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// PHONE NUMBER *</label>
              <input
                type="text"
                placeholder="+91 9876543210"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-mono-tech focus:outline-none focus:border-[#00f0ff]"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// RELATIONSHIP CLASS</label>
              <select
                value={form.relationship}
                onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value as ContactRelationship }))}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
              >
                <option value="General">General</option>
                <option value="Client">Client</option>
                <option value="Work">Work / Colleague</option>
                <option value="VIP">VIP (High Urgency Flag)</option>
                <option value="Family">Family</option>
                <option value="Spam">Spam / Block Candidate</option>
              </select>
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// EMAIL ADDRESS</label>
              <input
                type="email"
                placeholder="client@tech.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-xs text-slate-400 mb-1">// CONTEXT NOTES FOR AI</label>
              <input
                type="text"
                placeholder="e.g. Lead Developer for Web Project"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
              />
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={loading || !form.name.trim() || !form.phone.trim()}
            className="w-full hud-panel py-2.5 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider text-[#00f0ff] hover:bg-[#00f0ff] hover:text-black transition-all border-[#00f0ff]/40 shadow-[0_0_15px_rgba(0,240,255,0.2)] disabled:opacity-40"
          >
            {loading ? 'SAVING...' : 'REGISTER CONTACT'}
          </button>
        </div>

        {/* Contacts Grid */}
        <div className="lg:col-span-7 space-y-3">
          {contacts.length === 0 ? (
            <div className="hud-panel p-12 text-center text-slate-500 font-mono-tech text-xs border-[#00f0ff]/15">
              // NO CONTACTS REGISTERED YET. ADD CONTACTS SO JARVIS RECOGNIZES CALLERS.
            </div>
          ) : (
            contacts.map((c) => (
              <div
                key={c.id}
                className={`hud-panel p-4 flex items-center justify-between border transition-all ${
                  c.is_blocked ? 'border-rose-500/30 bg-rose-950/10' : 'border-[#00f0ff]/20 hover:border-[#00f0ff]/50'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#00f0ff]/10 border border-[#00f0ff]/30 flex items-center justify-center font-orbitron font-bold text-sm text-[#00f0ff]">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-rajdhani font-bold text-base text-slate-100">{c.name}</h4>
                      <span className={`text-[10px] font-mono-tech px-2 py-0.5 rounded border ${relationshipColors[c.relationship] || relationshipColors.General}`}>
                        {c.relationship}
                      </span>
                      {c.is_blocked && (
                        <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-rose-500 text-white font-bold">
                          BLOCKED
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-xs text-slate-400 flex items-center gap-3 mt-0.5">
                      <span className="text-cyan-300">{c.phone}</span>
                      {c.email && <span>{c.email}</span>}
                    </div>
                    {c.notes && <p className="font-rajdhani text-xs text-slate-400 mt-1">{c.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleBlock(c)}
                    className={`hud-panel px-2.5 py-1 text-xs font-mono-tech transition-colors ${
                      c.is_blocked ? 'text-emerald-400 border-emerald-500/40' : 'text-amber-400 border-amber-500/40'
                    }`}
                  >
                    {c.is_blocked ? 'UNBLOCK' : 'BLOCK'}
                  </button>

                  <button
                    onClick={() => handleDelete(c.id)}
                    className="hud-panel p-2 text-rose-400 hover:bg-rose-500/20 border-rose-500/30"
                    title="Delete contact"
                  >
                    <Icons.Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
