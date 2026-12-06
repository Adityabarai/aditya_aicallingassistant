import { useState, useEffect } from 'react';
import type { TaskItem, ReminderItem } from '../types';
import { getTasks, createTask, updateTask, deleteTask, getReminders, createReminder, deleteReminder } from '../services/api';
import { Icons } from '../components/Icons';

export default function TasksReminders() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');

  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState('');

  const loadAll = () => {
    Promise.all([getTasks(), getReminders()])
      .then(([t, r]) => {
        if (Array.isArray(t)) setTasks(t);
        if (Array.isArray(r)) setReminders(r);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddTask = async () => {
    if (!taskTitle.trim()) return;
    await createTask({ title: taskTitle, description: taskDesc, priority: taskPriority }).catch(() => {});
    setTaskTitle('');
    setTaskDesc('');
    loadAll();
  };

  const handleToggleTask = async (task: TaskItem) => {
    await updateTask(task.id, { completed: !task.completed });
    loadAll();
  };

  const handleDeleteTask = async (id: number) => {
    await deleteTask(id);
    loadAll();
  };

  const handleAddReminder = async () => {
    if (!reminderTitle.trim() || !reminderTime) return;
    await createReminder({ title: reminderTitle, remind_at: reminderTime }).catch(() => {});
    setReminderTitle('');
    setReminderTime('');
    loadAll();
  };

  const handleDeleteReminder = async (id: number) => {
    await deleteReminder(id);
    loadAll();
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#00f0ff]/15">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tech text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
            <span>ACTIONABLE DIRECTIVES // DERIVED FROM INCOMING CALLS</span>
          </div>
          <h2 className="font-orbitron text-2xl font-black text-slate-100 tracking-wider mt-1">
            TASKS & <span className="text-[#00f0ff] text-cyan-glow">REMINDERS</span>
          </h2>
        </div>

        <div className="hud-panel px-4 py-1.5 flex items-center gap-3 border-[#00f0ff]/30 text-xs font-mono-tech">
          <span>
            TASKS: <strong className="text-cyan-400">{tasks.filter((t) => !t.completed).length}</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            REMINDERS: <strong className="text-amber-400">{reminders.length}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Directives / Tasks */}
        <div className="space-y-4">
          <div className="hud-panel hud-corner p-5 border-[#00f0ff]/25 space-y-3">
            <span className="font-orbitron text-xs font-bold uppercase text-slate-200 block pb-2 border-b border-[#00f0ff]/15">
              QUEUE NEW DIRECTIVE
            </span>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="e.g. Return Rahul's call before 4 PM regarding project"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
              />

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional details..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  className="flex-1 bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-[#00f0ff]"
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as any)}
                  className="bg-[#030612] border border-[#00f0ff]/30 rounded-lg px-3 py-2 text-xs font-mono-tech text-slate-200"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <button
                onClick={handleAddTask}
                disabled={!taskTitle.trim()}
                className="w-full hud-panel py-2 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider text-[#00f0ff] hover:bg-[#00f0ff] hover:text-black transition-all border-[#00f0ff]/40 disabled:opacity-40"
              >
                COMMIT TASK
              </button>
            </div>
          </div>

          {/* Tasks List */}
          <div className="space-y-2.5">
            {tasks.map((t) => (
              <div
                key={t.id}
                className={`hud-panel p-3.5 flex items-start justify-between border transition-all ${
                  t.completed ? 'opacity-60 border-emerald-500/20' : 'border-[#00f0ff]/20'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => handleToggleTask(t)}
                    className={`mt-1 w-5 h-5 rounded border flex items-center justify-center text-xs font-bold transition-all ${
                      t.completed ? 'bg-emerald-500 border-emerald-400 text-black' : 'border-[#00f0ff]/40 bg-[#00f0ff]/10'
                    }`}
                  >
                    {t.completed && '✓'}
                  </button>
                  <div>
                    <h4 className={`font-rajdhani font-bold text-base ${t.completed ? 'line-through text-slate-400' : 'text-slate-100'}`}>
                      {t.title}
                    </h4>
                    {t.description && <p className="font-rajdhani text-xs text-slate-400">{t.description}</p>}
                    <span className="font-mono-tech text-[10px] text-cyan-300 mt-1 block">
                      PRIORITY: {t.priority} {t.call_id && '| EXTRACTED FROM CALL'}
                    </span>
                  </div>
                </div>

                <button onClick={() => handleDeleteTask(t.id)} className="text-rose-400 hover:text-rose-300 p-1">
                  <Icons.Trash className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Reminders & Chrono Alerts */}
        <div className="space-y-4">
          <div className="hud-panel hud-corner p-5 border-amber-500/25 space-y-3">
            <span className="font-orbitron text-xs font-bold uppercase text-slate-200 block pb-2 border-b border-amber-500/15">
              ARM CHRONO ALERT
            </span>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Alert description (e.g. Call client back)"
                value={reminderTitle}
                onChange={(e) => setReminderTitle(e.target.value)}
                className="w-full bg-[#030612] border border-amber-500/30 rounded-lg px-3.5 py-2 text-slate-100 text-sm font-rajdhani focus:outline-none focus:border-amber-400"
              />

              <input
                type="datetime-local"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full bg-[#030612] border border-amber-500/30 rounded-lg px-3.5 py-2 text-slate-100 text-xs font-mono-tech focus:outline-none focus:border-amber-400"
              />

              <button
                onClick={handleAddReminder}
                disabled={!reminderTitle.trim() || !reminderTime}
                className="w-full hud-panel py-2 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider text-amber-400 hover:bg-amber-400 hover:text-black transition-all border-amber-400/40 disabled:opacity-40"
              >
                ARM CHRONO ALERT
              </button>
            </div>
          </div>

          {/* Reminders List */}
          <div className="space-y-2.5">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="hud-panel p-3.5 flex items-center justify-between border-amber-500/20 hover:border-amber-400/50 transition-all"
              >
                <div>
                  <h4 className="font-rajdhani font-bold text-base text-slate-100">{r.title}</h4>
                  <span className="font-mono-tech text-xs text-amber-400 block mt-0.5">
                    TRIGGER: {new Date(r.remind_at).toLocaleString()}
                  </span>
                </div>

                <button onClick={() => handleDeleteReminder(r.id)} className="text-rose-400 hover:text-rose-300 p-1">
                  <Icons.Trash className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

