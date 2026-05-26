import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { proxyImg } from '../utils/imgProxy';
import { supabase } from '../lib/supabase';
import api from '../api';

const CATEGORIES = [
  'Product Complaint', 'Refund / Return Request', 'Order Status Query',
  'Influencer / Creator Collab', 'Sponsorship Request', 'Business / Brand Collab',
  'Service Introduction', 'General Appreciation', 'Media / PR Enquiry', 'Other',
];
const STATUSES = ['Open', 'In Progress', 'Replied', 'Completed', 'Escalated'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const ROLES = ['Support Agent', 'Sales', 'Manager', 'Operations', 'Marketing', 'Founder', 'Social Media Manager'];
const PLATFORM_OPTIONS = ['Instagram', 'Facebook', 'WhatsApp'];

function getMyId(platform) {
  return platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
}
function getOther(conv) {
  const myId = getMyId(conv.platform);
  return conv.participants?.find((p) => String(p.id) !== String(myId)) || null;
}
function getName(conv) {
  const other = getOther(conv);
  return other?.name || other?.id || 'Unknown';
}
function getPic(conv) {
  return getOther(conv)?.profile_pic_url || null;
}
function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
function formatAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  const days = Math.floor(diff / 86400000);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  return `${Math.floor(days / 30)} month${Math.floor(days / 30) > 1 ? 's' : ''} ago`;
}

// ── Reusable Dropdown ──────────────────────────────────────────────
function Dropdown({ label, value, options, onChange, minWidth = 130 }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref} style={{ minWidth }}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 hover:border-gray-300 transition"
      >
        <span className="truncate">{value || label}</span>
        <svg className="w-4 h-4 text-gray-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute top-full left-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 min-w-[190px]"
          onClick={(e) => e.stopPropagation()}
        >
          {value && (
            <button
              onClick={() => { onChange(null); setOpen(false); }}
              className="w-full text-left px-4 py-2 text-xs text-gray-400 hover:bg-gray-50"
            >
              Clear
            </button>
          )}
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition ${
                value === opt ? 'bg-gray-50 font-medium text-gray-900' : 'text-gray-700'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Small inline dropdown (inside cards) ──────────────────────────
function InlineDropdown({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 hover:border-gray-300 transition"
      >
        <span>{value || label}</span>
        <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute top-full left-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 min-w-[170px]"
          onClick={(e) => e.stopPropagation()}
        >
          {value && (
            <button onClick={() => { onChange(null); setOpen(false); }} className="w-full text-left px-3.5 py-1.5 text-xs text-gray-400 hover:bg-gray-50">Clear</button>
          )}
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left px-3.5 py-1.5 text-sm hover:bg-gray-50 ${value === opt ? 'font-medium text-gray-900' : 'text-gray-700'}`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Status badge with dropdown ─────────────────────────────────────
function StatusBadge({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex items-center gap-1 px-3 py-1 rounded-full border border-gray-700 text-gray-800 text-xs font-medium hover:bg-gray-50 transition"
      >
        {value}
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 py-1 min-w-[160px]"
          onClick={(e) => e.stopPropagation()}
        >
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => { onChange(s); setOpen(false); }}
              className={`w-full text-left px-3.5 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 transition ${value === s ? 'font-semibold text-gray-900' : 'text-gray-700'}`}
            >
              {value === s
                ? <svg className="w-3.5 h-3.5 text-purple-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                : <span className="w-3.5 h-3.5 shrink-0" />
              }
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Category flag (shown inline in card header) ────────────────────
const CATEGORY_STYLE = {
  'Product Complaint':        { bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200',     icon: '⚠️' },
  'Refund / Return Request':  { bg: 'bg-orange-50',  text: 'text-orange-600',  border: 'border-orange-200',  icon: '↩️' },
  'Order Status Query':       { bg: 'bg-blue-50',    text: 'text-blue-600',    border: 'border-blue-200',    icon: '📦' },
  'Influencer / Creator Collab':{ bg: 'bg-purple-50',text: 'text-purple-600',  border: 'border-purple-200',  icon: '🌟' },
  'Sponsorship Request':      { bg: 'bg-yellow-50',  text: 'text-yellow-700',  border: 'border-yellow-200',  icon: '💰' },
  'Business / Brand Collab':  { bg: 'bg-teal-50',   text: 'text-teal-700',    border: 'border-teal-200',    icon: '🤝' },
  'Service Introduction':     { bg: 'bg-gray-50',    text: 'text-gray-500',    border: 'border-gray-200',    icon: '📢' },
  'General Appreciation':     { bg: 'bg-green-50',   text: 'text-green-600',   border: 'border-green-200',   icon: '💚' },
  'Media / PR Enquiry':       { bg: 'bg-indigo-50',  text: 'text-indigo-600',  border: 'border-indigo-200',  icon: '📰' },
  'Other':                    { bg: 'bg-gray-50',    text: 'text-gray-500',    border: 'border-gray-200',    icon: '🏷️' },
};
function CategoryFlag({ value, aiClassified }) {
  if (!value) return null;
  const s = CATEGORY_STYLE[value] || CATEGORY_STYLE['Other'];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${s.bg} ${s.text} ${s.border} whitespace-nowrap`}>
      <span className="shrink-0 leading-none">{s.icon}</span>
      <span>{value}</span>
      {aiClassified && (
        <span className="shrink-0 text-[9px] opacity-60" title="AI classified">🤖</span>
      )}
    </span>
  );
}

// ── Priority badge ─────────────────────────────────────────────────
function PriorityBadge({ value }) {
  const cls = {
    High: 'bg-red-50 text-red-500 border-red-200',
    Medium: 'bg-yellow-50 text-yellow-600 border-yellow-200',
    Low: 'bg-green-50 text-green-600 border-green-200',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls[value] || cls.Medium}`}>
      {value}
    </span>
  );
}

// ── Platform label ─────────────────────────────────────────────────
function PlatformLabel({ platform }) {
  if (platform === 'instagram') {
    return (
      <span className="flex items-center gap-1 text-xs text-pink-500">
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
        Instagram
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs text-blue-500">
      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
      Facebook
    </span>
  );
}

// ── Stat card ──────────────────────────────────────────────────────
function StatCard({ icon, value, label, iconBg }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

// ── Conversation card ──────────────────────────────────────────────
function ConvCard({ conv, meta, onMetaChange, onOpen }) {
  const [expanded, setExpanded] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processError, setProcessError] = useState(null);
  const name = getName(conv);
  const pic = getPic(conv);
  const unread = conv.unread_count || 0;
  const time = conv.last_message?.created_time || conv.updated_time;
  const { category, status, priority, classified_at, trigger_message, assignee } = meta;
  const preview = trigger_message || conv.last_message?.text || '';
  const initials = name.charAt(0).toUpperCase() || '?';

  const processingTimerRef = useRef(null);

  // Stop spinner when realtime delivers classified_at
  useEffect(() => {
    if (classified_at && processing) {
      clearTimeout(processingTimerRef.current);
      setProcessing(false);
    }
  }, [classified_at]);

  const handleProcess = async () => {
    setProcessing(true);
    setProcessError(null);
    // Fallback: stop spinner after 35s regardless
    processingTimerRef.current = setTimeout(() => {
      setProcessing(false);
      setProcessError('Timed out — no response from AI. Check server logs and confirm Supabase SQL migration was run.');
    }, 35000);
    try {
      const myId = conv.platform === 'instagram'
        ? import.meta.env.VITE_IG_ACCOUNT_ID
        : import.meta.env.VITE_PAGE_ID;
      const customer = conv.participants?.find((p) => String(p.id) !== String(myId)) || conv.participants?.[0];
      const res = await api.post('/api/triage', {
        conversationId: conv.id,
        platform: conv.platform,
        message: preview,
        senderId: customer?.id ? String(customer.id) : conv.id,
        force: true,
      });
      if (!res.data?.ok) {
        const msg = res.data?.error || 'Triage failed — unknown error';
        clearTimeout(processingTimerRef.current);
        setProcessing(false);
        setProcessError(msg);
      }
      // Otherwise wait for realtime classified_at to arrive
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      clearTimeout(processingTimerRef.current);
      setProcessing(false);
      setProcessError(msg);
    }
  };

  return (
    <div className={`bg-white rounded-xl border shadow-sm ${unread > 0 ? 'border-l-4 border-l-amber-400 border-gray-100' : 'border-gray-100'}`}>
      <div className="px-5 pt-4 pb-4">
        {/* Row 1: avatar + name + badges */}
        <div className="flex items-start gap-3">
          {/* Checkbox */}
          <input
            type="checkbox"
            className="mt-1.5 w-4 h-4 rounded border-gray-300 text-purple-600 cursor-pointer shrink-0 accent-purple-600"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Avatar */}
          <div className="relative shrink-0">
            {pic ? (
              <img src={proxyImg(pic)} alt={name} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold ${
                conv.platform === 'facebook' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'
              }`}>
                {initials}
              </div>
            )}
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
            )}
          </div>

          {/* Name + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap leading-none">
              <button onClick={() => onOpen(conv)} className="font-semibold text-gray-900 text-sm hover:text-purple-600 transition">{name}</button>
              <span className="text-gray-200">·</span>
              <PlatformLabel platform={conv.platform} />
              <span className="text-gray-200">·</span>
              <span className="text-xs text-amber-500 font-medium">{formatAgo(time)}</span>
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">{formatDate(time)}</p>
          </div>

          {/* Right badges */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <CategoryFlag value={category} aiClassified={!!classified_at} />
            <PriorityBadge value={priority} />
            {assignee && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-600 border border-indigo-200 whitespace-nowrap">
                <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
                {assignee}
              </span>
            )}
            {status === 'Replied' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-green-50 text-green-600 border border-green-200 whitespace-nowrap">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Replied
              </span>
            )}
            <StatusBadge value={status} onChange={(v) => onMetaChange({ status: v || 'Open' })} />
            {unread > 0 && (
              <span className="w-6 h-6 rounded-full bg-gray-900 text-white text-[11px] font-bold flex items-center justify-center">
                {unread}
              </span>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); }}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition"
              title="Archive"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
              </svg>
            </button>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-gray-500 hover:bg-gray-50 transition"
            >
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${expanded ? '' : 'rotate-180'}`}
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
          </div>
        </div>

        {/* Message preview */}
        {preview && (
          <p className="mt-2.5 ml-12 text-sm text-gray-700 leading-relaxed line-clamp-2">{preview}</p>
        )}

        {/* Inline dropdowns */}
        <div className="mt-3 ml-12 flex items-center gap-2 flex-wrap">
          <InlineDropdown
            label="Category"
            value={category}
            options={CATEGORIES}
            onChange={(v) => onMetaChange({ category: v })}
          />
          <InlineDropdown
            label="Assign to"
            value={assignee}
            options={ROLES}
            onChange={(v) => onMetaChange({ assignee: v })}
          />
          <button
            onClick={() => onOpen(conv)}
            className="ml-auto text-xs text-purple-500 hover:text-purple-700 font-medium transition"
          >
            Open Chat →
          </button>
          <span className="text-xs text-gray-300 cursor-default">Activity Log</span>
        </div>
      </div>

      {/* Expanded area */}
      {expanded && (
        <div className="border-t border-gray-50 bg-gray-50/60 px-5 py-4 space-y-3">
          {/* AI Insight */}
          {classified_at ? (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base leading-none">🤖</span>
                  <span className="text-xs font-semibold text-blue-700">AI Classification</span>
                  <span className="text-[10px] text-blue-400">{formatDate(classified_at)}</span>
                </div>
                <button
                  onClick={handleProcess}
                  disabled={processing || !preview}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-blue-200 text-blue-600 text-[11px] font-semibold rounded-lg hover:bg-blue-100 disabled:opacity-40 transition"
                >
                  {processing ? (
                    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                  ) : (
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4"/></svg>
                  )}
                  {processing ? 'Processing…' : 'Reprocess'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {category && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-blue-200 text-xs font-medium text-blue-700">
                    🏷️ {category}
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border text-xs font-medium ${
                  priority === 'High' ? 'border-red-200 text-red-600' :
                  priority === 'Low'  ? 'border-green-200 text-green-600' :
                                        'border-yellow-200 text-yellow-700'
                }`}>
                  ⚡ {priority} Priority
                </span>
              </div>
              {(trigger_message || preview) && (
                <p className="text-xs text-blue-600 leading-relaxed italic">
                  "{(trigger_message || preview).slice(0, 400)}{(trigger_message || preview).length > 400 ? '…' : ''}"
                </p>
              )}
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-base leading-none">🤖</span>
                  <span className="text-xs text-gray-500">
                    {processing ? 'Classifying with AI…' : 'Not yet classified by AI'}
                  </span>
                </div>
                <button
                  onClick={handleProcess}
                  disabled={processing || !preview}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 disabled:opacity-40 transition"
                >
                  {processing ? (
                    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                  ) : (
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                  )}
                  {processing ? 'Processing…' : processError ? 'Retry' : 'Process with AI'}
                </button>
              </div>
              {processError && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2 leading-relaxed">
                  ⚠️ {processError}
                </p>
              )}
            </div>
          )}

          {/* Open full chat */}
          <button
            onClick={() => onOpen(conv)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white text-sm font-semibold hover:opacity-90 transition"
          >
            Open Full Conversation →
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────
export default function Dashboard({ conversations, loading, onOpenConversation }) {
  const [meta, setMeta] = useState({});
  const [metaLoading, setMetaLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPlatform, setFilterPlatform] = useState(null);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterStatus, setFilterStatus] = useState(null);
  const [filterPriority, setFilterPriority] = useState(null);
  const [statusChip, setStatusChip] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const [showAll, setShowAll] = useState(false);

  // ── Load meta from Supabase on mount ──────────────────────────
  useEffect(() => {
    supabase.from('conversation_meta').select('*').then(({ data }) => {
      if (data) {
        const map = {};
        data.forEach((row) => { map[row.id] = row; });
        setMeta(map);
      }
      setMetaLoading(false);
    });
  }, []);

  // ── Realtime subscription — auto-update when webhook classifies ─
  useEffect(() => {
    const channel = supabase
      .channel('dashboard-conv-meta')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversation_meta' },
        (payload) => {
          const row = payload.new || payload.old;
          if (!row?.id) return;
          if (payload.eventType === 'DELETE') {
            setMeta((prev) => { const next = { ...prev }; delete next[row.id]; return next; });
          } else {
            setMeta((prev) => ({ ...prev, [row.id]: { ...prev[row.id], ...row } }));
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const getMeta = (id) => ({
    category: null, status: 'Open', priority: 'Medium',
    show_on_dashboard: false, classified_at: null, assignee: null,
    ...meta[id],
  });

  const updateMeta = useCallback(async (id, patch) => {
    // If user manually sets category, also force show_on_dashboard = true
    const extra = patch.category ? { show_on_dashboard: true } : {};
    const updated = { ...getMeta(id), ...patch, ...extra };
    setMeta((prev) => ({ ...prev, [id]: updated }));
    await supabase.from('conversation_meta').upsert(
      { id, platform: updated.platform || 'unknown', ...patch, ...extra },
      { onConflict: 'id' }
    );
  }, [meta]);

  const enriched = useMemo(
    () => conversations.map((c) => ({ ...c, _meta: getMeta(c.id) })),
    [conversations, meta],
  );

  // Conversations visible on dashboard: actionable (show_on_dashboard) OR unread OR not yet classified
  const dashboardBase = useMemo(() => {
    const hasText = (c) => !!(c._meta.trigger_message || c.last_message?.text);
    if (showAll) return enriched.filter(hasText);
    return enriched.filter((c) =>
      hasText(c) && (
        (c.unread_count || 0) > 0 ||
        c._meta.show_on_dashboard === true ||
        !c._meta.classified_at
      )
    );
  }, [enriched, showAll]);

  const filtered = useMemo(() => {
    let list = dashboardBase;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) => getName(c).toLowerCase().includes(q) || (c.last_message?.text || '').toLowerCase().includes(q),
      );
    }
    if (filterPlatform) list = list.filter((c) => c.platform === filterPlatform.toLowerCase());
    if (filterCategory) list = list.filter((c) => c._meta.category === filterCategory);
    if (filterStatus) list = list.filter((c) => c._meta.status === filterStatus);
    if (filterPriority) list = list.filter((c) => c._meta.priority === filterPriority);
    if (statusChip !== 'All') list = list.filter((c) => c._meta.status === statusChip);
    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const ord = { High: 0, Medium: 1, Low: 2 };
        return (ord[a._meta.priority] ?? 1) - (ord[b._meta.priority] ?? 1);
      }
      return new Date(b.updated_time || 0) - new Date(a.updated_time || 0);
    }).slice(0, 10);
  }, [dashboardBase, search, filterPlatform, filterCategory, filterStatus, filterPriority, statusChip, sortBy]);

  const hiddenCount = enriched.length - dashboardBase.length;

  const stats = useMemo(() => ({
    total: conversations.length,
    open: enriched.filter((c) => c._meta.status === 'Open').length,
    replied: enriched.filter((c) => c._meta.status === 'Replied').length,
    highPriority: enriched.filter((c) => c._meta.priority === 'High').length,
  }), [enriched]);

  const needsAttention = filtered.filter((c) => (c.unread_count || 0) > 0);
  const rest = filtered.filter((c) => (c.unread_count || 0) === 0);

  if (loading || metaLoading) {
    return (
      <div className="flex-1 overflow-y-auto bg-gray-50">
        <div className="px-6 py-6 space-y-5">
          {/* stat skeletons */}
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-gray-100 animate-pulse shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-6 w-10 bg-gray-100 rounded animate-pulse" />
                  <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
          {/* search skeleton */}
          <div className="h-11 bg-white border border-gray-200 rounded-xl animate-pulse" />
          {/* card skeletons */}
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-gray-100 animate-pulse shrink-0" />
                <div className="w-9 h-9 rounded-full bg-gray-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 bg-gray-100 rounded animate-pulse" />
                  <div className="h-3 w-20 bg-gray-100 rounded animate-pulse" />
                </div>
                <div className="flex gap-2">
                  <div className="h-5 w-28 rounded-full bg-gray-100 animate-pulse" />
                  <div className="h-5 w-14 rounded-full bg-gray-100 animate-pulse" />
                  <div className="h-6 w-16 rounded-lg bg-gray-100 animate-pulse" />
                </div>
              </div>
              <div className="ml-12 h-3.5 w-3/4 bg-gray-100 rounded animate-pulse" />
              <div className="ml-12 h-3 w-1/2 bg-gray-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50">
      <div className="px-6 py-6 space-y-5">

        {/* ── Stats ── */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard
            value={stats.total} label="Total Messages"
            iconBg="bg-blue-50 text-blue-500"
            icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>}
          />
          <StatCard
            value={stats.open} label="Open"
            iconBg="bg-blue-50 text-blue-500"
            icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>}
          />
          <StatCard
            value={stats.replied} label="Replied"
            iconBg="bg-green-50 text-green-500"
            icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>}
          />
          <StatCard
            value={stats.highPriority} label="High Priority"
            iconBg="bg-red-50 text-red-500"
            icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>}
          />
        </div>

        {/* ── Search ── */}
        <div className="relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, message, or order number..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent placeholder-gray-300 shadow-sm"
          />
        </div>

        {/* ── Filter row ── */}
        <div className="flex items-center gap-3 flex-wrap">
          <Dropdown label="Platform" value={filterPlatform} options={PLATFORM_OPTIONS} onChange={setFilterPlatform} minWidth={120} />
          <Dropdown label="Category" value={filterCategory} options={CATEGORIES} onChange={setFilterCategory} minWidth={130} />
          <Dropdown label="Status" value={filterStatus} options={STATUSES} onChange={setFilterStatus} minWidth={110} />
          <Dropdown label="Priority" value={filterPriority} options={PRIORITIES} onChange={setFilterPriority} minWidth={110} />
          <div className="ml-auto flex items-center gap-2">
            {[['date', 'Date'], ['priority', 'Priority']].map(([id, lbl]) => (
              <button
                key={id}
                onClick={() => setSortBy(id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  sortBy === id ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
                </svg>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* ── Status chips ── */}
        <div className="flex items-center gap-2 flex-wrap">
          {['All', ...STATUSES].map((chip) => {
            const cnt = chip === 'All'
              ? filtered.length
              : enriched.filter((c) => c._meta.status === chip).length;
            const active = statusChip === chip;
            return (
              <button
                key={chip}
                onClick={() => setStatusChip(chip)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                  active ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {chip}
                {!active && cnt > 0 && <span className="ml-1 text-xs text-gray-400">({cnt})</span>}
              </button>
            );
          })}
        </div>

        {/* ── AI triage notice ── */}
        {!showAll && hiddenCount > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 bg-gray-100 rounded-xl border border-gray-200">
            <span className="text-xs text-gray-500">
              🤖 AI hid <span className="font-semibold text-gray-700">{hiddenCount}</span> low-priority / social conversation{hiddenCount !== 1 ? 's' : ''} (appreciation, acks)
            </span>
            <button onClick={() => setShowAll(true)} className="text-xs text-purple-600 font-medium hover:underline">
              Show all
            </button>
          </div>
        )}
        {showAll && hiddenCount > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 bg-purple-50 rounded-xl border border-purple-100">
            <span className="text-xs text-purple-700">Showing all conversations including AI-filtered ones</span>
            <button onClick={() => setShowAll(false)} className="text-xs text-purple-600 font-medium hover:underline">
              Hide social
            </button>
          </div>
        )}

        {/* ── Cards ── */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400 text-sm">No conversations match your filters</div>
        ) : (
          <>
            {needsAttention.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                  <span className="text-amber-500 text-sm">⚠️</span>
                  <span className="text-sm font-semibold text-amber-700">Needs Attention ({needsAttention.length})</span>
                </div>
                {needsAttention.map((conv) => (
                  <ConvCard
                    key={conv.id}
                    conv={conv}
                    meta={conv._meta}
                    onMetaChange={(patch) => updateMeta(conv.id, patch)}
                    onOpen={onOpenConversation}
                  />
                ))}
              </section>
            )}

            {rest.length > 0 && (
              <section className="space-y-3">
                {needsAttention.length > 0 && (
                  <div className="flex items-center gap-2 px-4 py-2">
                    <span className="text-sm font-semibold text-gray-400">All Conversations ({rest.length})</span>
                  </div>
                )}
                {rest.map((conv) => (
                  <ConvCard
                    key={conv.id}
                    conv={conv}
                    meta={conv._meta}
                    onMetaChange={(patch) => updateMeta(conv.id, patch)}
                    onOpen={onOpenConversation}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
