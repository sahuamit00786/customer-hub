import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

// ── Primitives ─────────────────────────────────────────────────────

function Toggle({ checked, onChange }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${checked ? 'bg-blue-500' : 'bg-gray-200'}`}>
      <span className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform"
        style={{ transform: checked ? 'translateX(18px)' : 'translateX(2px)' }} />
    </button>
  );
}

function PriorityPill({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const cls = { High: 'bg-red-50 text-red-500 border-red-200', Medium: 'bg-yellow-50 text-yellow-600 border-yellow-200', Low: 'bg-green-50 text-green-600 border-green-200' };
  return (
    <div className="relative">
      <button onClick={() => setOpen(v => !v)} className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls[value] || cls.Medium}`}>
        {value}
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 min-w-[110px]">
          {['High', 'Medium', 'Low'].map(p => (
            <button key={p} onClick={() => { onChange(p); setOpen(false); }}
              className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 ${value === p ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function AddBtn({ onClick, label }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      {label}
    </button>
  );
}

function Card({ id, icon, title, children }) {
  return (
    <div id={id} className="border border-gray-200 rounded-2xl bg-white overflow-visible scroll-mt-6">
      <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-100">
        <span className="text-lg leading-none">{icon}</span>
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

// ── Sections ───────────────────────────────────────────────────────

function Usage() {
  return (
    <div className="space-y-5">
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-600">Messages this month</span>
          <span className="font-semibold text-gray-800">347 / 500</span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-2 bg-blue-500 rounded-full" style={{ width: '69.4%' }} />
        </div>
        <p className="text-xs text-gray-400 mt-1.5">Resets on June 1, 2026</p>
      </div>
      <div className="border border-gray-100 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">Growth Plan</p>
          <p className="text-xs text-gray-400 mt-0.5">500 messages · 3 platforms · 5 team members</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-0.5 bg-blue-50 text-blue-600 text-xs font-bold rounded-full">Current</span>
          <button className="px-4 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition">Upgrade</button>
        </div>
      </div>
    </div>
  );
}

function Categories() {
  const [list, setList] = useState([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('categories').select('*').order('created_at').then(({ data }) => {
      if (data) setList(data);
      setLoading(false);
    });
  }, []);

  const add = async () => {
    if (!newName.trim()) return;
    const { data } = await supabase.from('categories').insert({ name: newName.trim(), priority: 'Medium' }).select().single();
    if (data) setList(p => [...p, data]);
    setNewName('');
  };

  const remove = async (id) => {
    await supabase.from('categories').delete().eq('id', id);
    setList(p => p.filter(c => c.id !== id));
  };

  const updatePriority = async (id, priority) => {
    await supabase.from('categories').update({ priority }).eq('id', id);
    setList(p => p.map(c => c.id === id ? { ...c, priority } : c));
  };

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <div className="space-y-1">
      {list.map(cat => (
        <div key={cat.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
          <span className="text-sm text-gray-800 font-medium">{cat.name}</span>
          <div className="flex items-center gap-2">
            <PriorityPill value={cat.priority} onChange={p => updatePriority(cat.id, p)} />
            <button onClick={() => remove(cat.id)} className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-400 transition rounded">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
      ))}
      <div className="flex items-center gap-2 pt-3">
        <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="New category name…"
          className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300" />
        <AddBtn onClick={add} label="Add Category" />
      </div>
    </div>
  );
}

function Assignees() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ role: '', email: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('assignees').select('*').order('created_at').then(({ data }) => {
      if (data) setList(data);
      setLoading(false);
    });
  }, []);

  const add = async () => {
    if (!form.role.trim() || !form.email.trim()) return;
    const { data } = await supabase.from('assignees').insert(form).select().single();
    if (data) setList(p => [...p, data]);
    setForm({ role: '', email: '' });
  };

  const remove = async (id) => {
    await supabase.from('assignees').delete().eq('id', id);
    setList(p => p.filter(x => x.id !== id));
  };

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <div className="space-y-1">
      {list.map(a => (
        <div key={a.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
          <div><span className="text-sm font-semibold text-gray-800">{a.role}</span><span className="ml-2 text-xs text-gray-400">{a.email}</span></div>
          <button onClick={() => remove(a.id)} className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-400 transition rounded">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2 pt-3">
        <select
          value={form.role}
          onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
          className="w-44 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-gray-700"
        >
          <option value="">Role…</option>
          <option>Support Agent</option>
          <option>Sales</option>
          <option>Manager</option>
          <option>Operations</option>
          <option>Marketing</option>
          <option>Founder</option>
          <option>Social Media Manager</option>
        </select>
        <input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Email…" className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300" />
        <AddBtn onClick={add} label="Add" />
      </div>
      <p className="text-xs text-gray-400 leading-relaxed pt-3">When an assignee is changed, only the current assignee can submit responses.</p>
    </div>
  );
}

function Brand() {
  const [b, setB] = useState({ name: '', tone: 'Friendly & Casual', sign_off: 'Warm regards, Support Team', support_email: '', whatsapp: '' });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase.from('brand_settings').select('*').eq('id', 1).single().then(({ data }) => {
      if (data) setB({ name: data.name || '', tone: data.tone || 'Friendly & Casual', sign_off: data.sign_off || '', support_email: data.support_email || '', whatsapp: data.whatsapp || '' });
      setLoading(false);
    });
  }, []);

  const save = async () => {
    await supabase.from('brand_settings').upsert({ id: 1, ...b, updated_at: new Date().toISOString() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const rows = [
    { key: 'name', label: 'Business Name', placeholder: 'Your Brand Name' },
    { key: 'sign_off', label: 'Default Sign off', placeholder: 'Warm regards, Support Team' },
    { key: 'support_email', label: 'Support Email', placeholder: 'support@yourbrand.com' },
    { key: 'whatsapp', label: 'WhatsApp Number', placeholder: '+91 98765 43210' },
  ];

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <div className="space-y-4">
      {rows.map(({ key, label, placeholder }) => (
        <div key={key}>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">{label}</label>
          <input value={b[key]} onChange={e => setB(p => ({ ...p, [key]: e.target.value }))} placeholder={placeholder}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300" />
        </div>
      ))}
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1.5">Brand Tone of Voice</label>
        <select value={b.tone} onChange={e => setB(p => ({ ...p, tone: e.target.value }))} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
          {['Friendly & Casual', 'Professional & Formal', 'Empathetic & Warm', 'Bold & Direct'].map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      <button onClick={save} className={`px-5 py-2 text-white text-sm font-semibold rounded-lg transition ${saved ? 'bg-green-500' : 'bg-purple-600 hover:bg-purple-700'}`}>
        {saved ? '✓ Saved' : 'Save Changes'}
      </button>
    </div>
  );
}

function TemplateModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || { title: '', body: '' });
  const isEdit = !!initial?.id;

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) return;
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900">{isEdit ? 'Edit Template' : 'New Template'}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Title</label>
            <input
              autoFocus
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Order follow-up"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Message</label>
            <textarea
              value={form.body}
              onChange={e => setForm(p => ({ ...p, body: e.target.value }))}
              placeholder="Type the template message…"
              rows={5}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300 resize-none leading-relaxed"
            />
          </div>
        </div>
        <div className="px-6 pb-5 flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition">Cancel</button>
          <button onClick={handleSave} disabled={!form.title.trim() || !form.body.trim()} className="px-5 py-2 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 disabled:opacity-40 transition">
            {isEdit ? 'Save Changes' : 'Add Template'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Templates() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', item }

  useEffect(() => {
    supabase.from('templates').select('*').order('created_at').then(({ data }) => {
      if (data) setItems(data);
      setLoading(false);
    });
  }, []);

  const handleSave = async (form) => {
    if (modal?.mode === 'edit') {
      await supabase.from('templates').update({ title: form.title, body: form.body }).eq('id', modal.item.id);
      setItems(p => p.map(t => t.id === modal.item.id ? { ...t, ...form } : t));
    } else {
      const { data } = await supabase.from('templates').insert({ title: form.title, body: form.body }).select().single();
      if (data) setItems(p => [...p, data]);
    }
    setModal(null);
  };

  const remove = async (id) => {
    await supabase.from('templates').delete().eq('id', id);
    setItems(p => p.filter(t => t.id !== id));
  };

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <>
      <div className="space-y-2">
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
          {items.map(t => (
            <div key={t.id} className="border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition group">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-gray-800">{t.title}</p>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                  <button onClick={() => setModal({ mode: 'edit', item: t })} className="w-6 h-6 flex items-center justify-center rounded text-gray-400 hover:text-purple-500 hover:bg-purple-50 transition" title="Edit">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button onClick={() => remove(t.id)} className="w-6 h-6 flex items-center justify-center rounded text-gray-400 hover:text-red-400 hover:bg-red-50 transition" title="Delete">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-1 leading-relaxed line-clamp-2">{t.body}</p>
            </div>
          ))}
        </div>
        <div className="pt-1">
          <AddBtn onClick={() => setModal({ mode: 'add' })} label="Add New Template" />
        </div>
      </div>

      {modal && (
        <TemplateModal
          initial={modal.mode === 'edit' ? modal.item : null}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

function Automations() {
  const [rules, setRules] = useState([
    { id: 1, on: true, parts: ['If ANY message has been ', { hl: 'Open or In Progress' }, ' for more than ', { inp: '24' }, ' hours without a response'], action: '→ automatically change Priority to High and notify the assignee' },
    { id: 2, on: true, parts: ['If status is ', { hl: 'Escalated' }], action: '→ automatically assign to Founder' },
    { id: 3, on: true, parts: ['If category is ', { hl: 'Product Complaint' }, ' and Priority is ', { hl: 'High' }], action: '→ add a 🔴 flag icon to the card' },
    { id: 4, on: true, parts: ['If message mentions ', { hl: 'physical store, retail shop, chemist or supermarket' }], action: '→ assign to Retail Sales and flag as Offline Purchase' },
  ]);
  return (
    <div className="space-y-3">
      {rules.map(r => (
        <div key={r.id} className="flex items-start gap-3 p-4 border border-gray-100 rounded-xl hover:border-gray-200 transition">
          <Toggle checked={r.on} onChange={v => setRules(p => p.map(x => x.id === r.id ? { ...x, on: v } : x))} />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-700 leading-relaxed">
              {r.parts.map((pt, i) =>
                typeof pt === 'string' ? <span key={i}>{pt}</span>
                : pt.hl ? <span key={i} className="font-semibold text-gray-900">{pt.hl}</span>
                : <input key={i} defaultValue={pt.inp} className="inline w-12 px-1 py-0.5 text-xs border border-gray-200 rounded text-center focus:outline-none focus:ring-1 focus:ring-purple-400 mx-0.5" />
              )}
            </p>
            <p className="text-xs text-blue-500 mt-1">{r.action}</p>
          </div>
        </div>
      ))}
      <AddBtn onClick={() => {}} label="Add New Rule" />
    </div>
  );
}

function Notifications() {
  const [prefs, setPrefs] = useState({ email: false, daily: false, workflow: false });
  const items = [
    { key: 'email', label: 'Email Notification', sub: 'Receive an email when a new message arrives.' },
    { key: 'daily', label: 'Daily Summary Email', sub: 'Get a daily digest of all conversations.' },
    { key: 'workflow', label: 'Email-Based Response Workflow', sub: 'Coming soon — requires backend connection.' },
  ];
  return (
    <div className="space-y-3">
      {items.map(({ key, label, sub }) => (
        <div key={key} className="flex items-start gap-3 p-4 border border-gray-100 rounded-xl">
          <input type="checkbox" checked={prefs[key]} onChange={e => setPrefs(p => ({ ...p, [key]: e.target.checked }))} className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-purple-600 cursor-pointer" />
          <div>
            <p className="text-sm font-medium text-gray-800">{label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Platforms() {
  const list = [
    { name: 'Instagram', icon: '📸', connected: !!import.meta.env.VITE_IG_ACCOUNT_ID },
    { name: 'Facebook', icon: '📘', connected: !!import.meta.env.VITE_PAGE_ID },
    { name: 'WhatsApp', icon: '💬', connected: false },
    { name: 'Email', icon: '✉️', connected: false },
  ];
  return (
    <div className="space-y-2">
      {list.map(({ name, icon, connected }) => (
        <div key={name} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-gray-200 transition">
          <div className="flex items-center gap-3">
            <span className="text-2xl leading-none">{icon}</span>
            <span className="text-sm font-medium text-gray-800">{name}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${connected ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
              {connected ? 'Connected' : 'Not Connected'}
            </span>
            {!connected && (
              <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-50 transition">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
                </svg>
                Connect
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function Team() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', role: 'Agent', email: '' });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    supabase.from('team_members').select('*').order('created_at').then(({ data }) => {
      if (data) setMembers(data);
      setLoading(false);
    });
  }, []);

  const add = async () => {
    if (!form.name.trim() || !form.email.trim()) return;
    const { data } = await supabase.from('team_members').insert(form).select().single();
    if (data) setMembers(p => [...p, data]);
    setForm({ name: '', role: 'Agent', email: '' });
    setAdding(false);
  };

  const remove = async (id) => {
    await supabase.from('team_members').delete().eq('id', id);
    setMembers(p => p.filter(m => m.id !== id));
  };

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <div className="space-y-2">
      {members.map(m => (
        <div key={m.id} className="flex items-center gap-3 p-4 border border-gray-100 rounded-xl hover:border-gray-200 transition group">
          <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold shrink-0">{m.name.charAt(0)}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800">{m.name}</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.role === 'Admin' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>{m.role}</span>
            </div>
            <p className="text-xs text-gray-400">{m.email}</p>
          </div>
          <button onClick={() => remove(m.id)} className="opacity-0 group-hover:opacity-100 transition text-gray-300 hover:text-red-400">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      ))}
      {adding ? (
        <div className="border border-purple-200 rounded-xl p-4 space-y-2">
          <div className="flex gap-2">
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Name…"
              className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300" />
            <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
              className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white">
              <option>Support Agent</option>
              <option>Sales</option>
              <option>Manager</option>
              <option>Operations</option>
              <option>Marketing</option>
              <option>Founder</option>
              <option>Social Media Manager</option>
              <option>Admin</option>
            </select>
          </div>
          <input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Email…"
            className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300" />
          <div className="flex gap-2">
            <button onClick={add} className="px-3 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition">Save</button>
            <button onClick={() => { setAdding(false); setForm({ name: '', role: 'Agent', email: '' }); }} className="px-3 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition">Cancel</button>
          </div>
        </div>
      ) : (
        <div className="pt-1"><AddBtn onClick={() => setAdding(true)} label="Add Team Member" /></div>
      )}
    </div>
  );
}

// ── LLM ───────────────────────────────────────────────────────────

const ANTHROPIC_MODELS = [
  { id: 'claude-opus-4-7',             name: 'Claude Opus 4.7',                      reasoning: true },
  { id: 'claude-sonnet-4-6',           name: 'Claude Sonnet 4.6',                    reasoning: true },
  { id: 'claude-haiku-4-5-20251001',   name: 'Claude Haiku 4.5',                     reasoning: false },
  { id: 'claude-3-7-sonnet-20250219',  name: 'Claude 3.7 Sonnet (Extended Thinking)', reasoning: true },
  { id: 'claude-3-5-sonnet-20241022',  name: 'Claude 3.5 Sonnet',                    reasoning: false },
  { id: 'claude-3-5-haiku-20241022',   name: 'Claude 3.5 Haiku',                     reasoning: false },
  { id: 'claude-3-opus-20240229',      name: 'Claude 3 Opus',                        reasoning: false },
];

function LLM() {
  const [provider, setProvider] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [reasoningOnly, setReasoningOnly] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    supabase.from('llm_settings').select('*').eq('id', 1).single().then(({ data }) => {
      if (data) {
        setProvider(data.provider || '');
        setApiKey(data.api_key || '');
        setSelectedModel(data.model_id || '');
        if (data.provider === 'anthropic') setModels(ANTHROPIC_MODELS);
      }
      setLoading(false);
    });
  }, []);

  const fetchModels = async (prov = provider, key = apiKey) => {
    if (!prov || !key.trim()) return;
    setFetching(true);
    setFetchError('');
    setModels([]);
    setSelectedModel('');
    try {
      if (prov === 'anthropic') {
        setModels(ANTHROPIC_MODELS);
      } else {
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${key}` },
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error?.message || `HTTP ${res.status}`);
        }
        const json = await res.json();
        const relevant = json.data
          .filter(m => /^(gpt|o\d)/.test(m.id))
          .map(m => ({
            id: m.id,
            name: m.id,
            reasoning: /^o\d/.test(m.id),
          }))
          .sort((a, b) => {
            if (a.reasoning !== b.reasoning) return a.reasoning ? -1 : 1;
            return b.id.localeCompare(a.id);
          });
        setModels(relevant);
      }
    } catch (e) {
      setFetchError(e.message);
    }
    setFetching(false);
  };

  const handleProviderChange = (prov) => {
    setProvider(prov);
    setModels([]);
    setSelectedModel('');
    setFetchError('');
    if (prov === 'anthropic') {
      setModels(ANTHROPIC_MODELS);
    } else if (apiKey.trim()) {
      fetchModels(prov, apiKey);
    }
  };

  const save = async () => {
    await supabase.from('llm_settings').upsert({
      id: 1, provider, api_key: apiKey, model_id: selectedModel, updated_at: new Date().toISOString(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testLlm = async () => {
    if (!provider || !apiKey.trim() || !selectedModel) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/test-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, api_key: apiKey, model_id: selectedModel }),
      });
      const json = await res.json();
      if (json.ok) {
        setTestResult({ ok: true, msg: `✓ Connected — model replied: "${json.reply}"` });
      } else {
        setTestResult({ ok: false, msg: json.error || 'Test failed' });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: e.message });
    } finally {
      setTesting(false);
    }
  };

  const displayed = reasoningOnly ? models.filter(m => m.reasoning) : models;

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;

  return (
    <div className="space-y-5">

      {/* Provider */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-2">Provider</label>
        <div className="flex gap-3">
          {[
            { id: 'openai',    label: 'OpenAI',    icon: '🟢' },
            { id: 'anthropic', label: 'Anthropic', icon: '🟣' },
          ].map(p => (
            <button
              key={p.id}
              onClick={() => handleProviderChange(p.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition ${
                provider === p.id
                  ? 'border-purple-400 bg-purple-50 text-purple-700'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span>{p.icon}</span>{p.label}
            </button>
          ))}
        </div>
      </div>

      {/* API Key */}
      {provider && (
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-2">
            {provider === 'openai' ? 'OpenAI API Key' : 'Anthropic API Key'}
          </label>
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder={provider === 'openai' ? 'sk-...' : 'sk-ant-...'}
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder-gray-300 font-mono"
            />
            {provider === 'openai' && (
              <button
                onClick={() => fetchModels()}
                disabled={fetching || !apiKey.trim()}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-semibold rounded-lg hover:bg-gray-800 disabled:opacity-40 transition flex items-center gap-1.5"
              >
                {fetching ? (
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4"/></svg>
                )}
                Fetch Models
              </button>
            )}
          </div>
          {fetchError && <p className="text-xs text-red-500 mt-1.5">{fetchError}</p>}
        </div>
      )}

      {/* Models */}
      {models.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-gray-500">Select Model</label>
            <button
              onClick={() => setReasoningOnly(v => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                reasoningOnly ? 'bg-purple-50 text-purple-700 border-purple-200' : 'text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/></svg>
              Reasoning only
            </button>
          </div>
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            {displayed.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setSelectedModel(m.id)}
                className={`w-full flex items-center justify-between px-4 py-3 text-left transition border-b border-gray-50 last:border-0 ${
                  selectedModel === m.id ? 'bg-purple-50' : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedModel === m.id ? 'border-purple-600' : 'border-gray-300'
                  }`}>
                    {selectedModel === m.id && <div className="w-2 h-2 rounded-full bg-purple-600" />}
                  </div>
                  <span className={`text-sm font-mono ${selectedModel === m.id ? 'text-purple-700 font-semibold' : 'text-gray-700'}`}>{m.name}</span>
                </div>
                {m.reasoning && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                    Reasoning
                  </span>
                )}
              </button>
            ))}
          </div>
          {displayed.length === 0 && <p className="text-xs text-gray-400 text-center py-4">No reasoning models found for this provider.</p>}
        </div>
      )}

      {/* Save + Test */}
      {provider && (
        <div className="space-y-3">
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={save}
              disabled={!selectedModel}
              className={`px-5 py-2 text-white text-sm font-semibold rounded-lg transition disabled:opacity-40 ${saved ? 'bg-green-500' : 'bg-purple-600 hover:bg-purple-700'}`}
            >
              {saved ? '✓ Saved' : 'Save LLM Settings'}
            </button>
            <button
              onClick={testLlm}
              disabled={testing || !selectedModel || !apiKey.trim()}
              className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-800 disabled:opacity-40 transition flex items-center gap-2"
            >
              {testing ? (
                <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
              ) : (
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
              )}
              {testing ? 'Testing…' : 'Test LLM'}
            </button>
          </div>
          {testResult && (
            <p className={`text-sm font-medium px-3 py-2 rounded-lg ${testResult.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
              {testResult.msg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Section registry ───────────────────────────────────────────────

const SECTIONS = [
  { id: 'categories',    label: 'Categories',       icon: '🏷️', component: Categories },
  { id: 'assignees',     label: 'Assignees',        icon: '👥', component: Assignees },
  { id: 'templates',     label: 'Templates',        icon: '📝', component: Templates },
  { id: 'automations',   label: 'Automations',      icon: '⚡', component: Automations },
  { id: 'llm',           label: 'LLM',              icon: '🧠', component: LLM },
  { id: 'notifications', label: 'Notifications',    icon: '🔔', component: Notifications },
  { id: 'platforms',     label: 'Platforms',        icon: '🔌', component: Platforms },
  { id: 'team',          label: 'Team Members',     icon: '👤', component: Team },
];

// ── Main ───────────────────────────────────────────────────────────

export default function Settings() {
  const [active, setActive] = useState('usage');
  const [hovered, setHovered] = useState(null);
  const scrollRef = useRef(null);
  const observersRef = useRef([]);

  // Scroll spy via IntersectionObserver
  useEffect(() => {
    observersRef.current.forEach(o => o.disconnect());
    observersRef.current = [];

    const container = scrollRef.current;
    if (!container) return;

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActive(id); },
        { root: container, rootMargin: '-20% 0px -60% 0px', threshold: 0 }
      );
      obs.observe(el);
      observersRef.current.push(obs);
    });

    return () => observersRef.current.forEach(o => o.disconnect());
  }, []);

  const scrollTo = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const highlighted = hovered || active;

  return (
    <div className="flex-1 flex overflow-hidden bg-gray-50">

      {/* ── Left sidebar ── */}
      <aside className="w-52 shrink-0 bg-white border-r border-gray-200 flex flex-col py-5">
        <p className="px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Settings</p>
        <nav className="flex flex-col gap-0.5 px-2">
          {SECTIONS.map(s => {
            const isHighlighted = highlighted === s.id;
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                onMouseEnter={() => setHovered(s.id)}
                onMouseLeave={() => setHovered(null)}
                className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 font-semibold'
                    : isHighlighted
                    ? 'bg-gray-50 text-gray-700 font-medium'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <span className="text-base leading-none">{s.icon}</span>
                {s.label}
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ── Content ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto bg-gray-50">
        <div className="px-8 py-6 space-y-5">
          {SECTIONS.map(({ id, icon, label, component: Component }) => (
            <Card key={id} id={id} icon={icon} title={label}>
              <Component />
            </Card>
          ))}
        </div>
      </div>

    </div>
  );
}
