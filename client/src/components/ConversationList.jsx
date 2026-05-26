import { useState } from 'react';
import { proxyImg } from '../utils/imgProxy';

function getMyId(platform) {
  return platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
}

function getOther(conversation) {
  const myId = getMyId(conversation.platform);
  return conversation.participants?.find((p) => String(p.id) !== String(myId)) || null;
}

function getName(conversation) {
  const other = getOther(conversation);
  if (other?.name) return other.name;
  if (other?.id) return other.id;
  if (conversation.platform === 'instagram' && conversation.id)
    return `IG · ${String(conversation.id).slice(-8)}`;
  return 'Unknown';
}

function getPic(conversation) {
  return getOther(conversation)?.profile_pic_url || null;
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000)
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (diff < 7 * 86400000)
    return d.toLocaleDateString(undefined, { weekday: 'short' });
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function PlatformDot({ platform }) {
  const base = 'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-white';
  if (platform === 'facebook') {
    return (
      <span className={`${base} bg-blue-600`}>
        <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`${base} bg-gradient-to-br from-purple-500 to-pink-500`}>
      <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
      </svg>
    </span>
  );
}

function Avatar({ conversation }) {
  const pic = getPic(conversation);
  const name = getName(conversation);
  return (
    <div className="relative shrink-0 w-11 h-11">
      {pic ? (
        <img src={proxyImg(pic)} alt={name} className="w-11 h-11 rounded-full object-cover" />
      ) : (
        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base ${
          conversation.platform === 'facebook' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'
        }`}>
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <PlatformDot platform={conversation.platform} />
    </div>
  );
}

const PLATFORM_TABS = [
  { id: 'all', label: 'All' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

const MSG_FILTERS = [
  { id: 'all', label: 'All Messages' },
  { id: 'unread', label: 'Unread' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'assigned', label: 'Assigned' },
];

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
  platformFilter,
  onFilterChange,
  counts,
  loading,
  error,
  partialErrors = [],
}) {
  const [search, setSearch] = useState('');
  const [msgFilter, setMsgFilter] = useState('all');

  const unreadCount = conversations.filter((c) => (c.unread_count || 0) > 0).length;

  const visible = conversations
    .filter((c) => platformFilter === 'all' || c.platform === platformFilter)
    .filter((c) => msgFilter !== 'unread' || (c.unread_count || 0) > 0)
    .filter((c) => {
      const q = search.trim().toLowerCase();
      return !q || getName(c).toLowerCase().includes(q);
    });

  return (
    <aside className="w-80 md:w-96 flex flex-col bg-white border-r border-gray-100 shrink-0 h-full">

      {/* ── Platform tabs ── */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100 space-y-3">

        <div className="flex items-center gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {PLATFORM_TABS.map((tab) => {
            const cnt = tab.id === 'all' ? conversations.length
              : tab.id === 'whatsapp' ? 0
              : (counts[tab.id] ?? 0);
            const active = platformFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onFilterChange(tab.id)}
                disabled={tab.id === 'whatsapp'}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed'
                }`}
              >
                {tab.label}
                <span className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 ${
                  active ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-400'
                }`}>{cnt}</span>
              </button>
            );
          })}
        </div>

        {/* ── Message filter chips ── */}
        <div className="flex items-center gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {MSG_FILTERS.map((f) => {
            const cnt = f.id === 'all' ? visible.length : f.id === 'unread' ? unreadCount : null;
            const active = msgFilter === f.id;
            const disabled = f.id === 'waiting' || f.id === 'assigned';
            return (
              <button
                key={f.id}
                onClick={() => !disabled && setMsgFilter(f.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gray-900 text-white'
                    : disabled
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {f.label}
                {cnt !== null && (
                  <span className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 ${
                    active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400'
                  }`}>{cnt}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Search ── */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 focus:bg-white placeholder-gray-300 transition"
          />
        </div>

        {partialErrors.length > 0 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800 text-[11px] space-y-1">
            {partialErrors.map((e) => (
              <p key={e.platform}><span className="font-semibold capitalize">{e.platform}:</span> {e.hint || e.error}</p>
            ))}
          </div>
        )}
      </div>

      {/* ── List ── */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-50">
                <div className="w-11 h-11 rounded-full bg-gray-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-gray-100 rounded-full animate-pulse w-28" />
                  <div className="h-3 bg-gray-100 rounded-full animate-pulse w-44" />
                </div>
                <div className="h-3 bg-gray-100 rounded-full animate-pulse w-10 shrink-0" />
              </div>
            ))}
          </>
        )}

        {!loading && error && (
          <p className="p-4 text-red-500 text-sm text-center">{error}</p>
        )}

        {!loading && !error && visible.length === 0 && (
          <p className="p-6 text-gray-400 text-sm text-center">No conversations found</p>
        )}

        {!loading && visible.map((conv) => {
          const isSelected = conv.id === selectedId;
          const unread = conv.unread_count || 0;
          const name = getName(conv);
          const preview = conv.last_message?.text?.trim() || '';
          const time = formatTime(conv.last_message?.created_time || conv.updated_time);

          return (
            <button
              key={`${conv.platform}-${conv.id}`}
              onClick={() => onSelect(conv)}
              className={`w-full text-left flex items-center gap-3 px-4 py-3.5 border-b border-gray-50 transition-colors ${
                isSelected
                  ? 'bg-amber-50 border-l-[3px] border-l-amber-400'
                  : unread > 0
                  ? 'bg-blue-50/40 border-l-[3px] border-l-blue-500 hover:bg-blue-50'
                  : 'hover:bg-gray-50'
              }`}
            >
              <Avatar conversation={conv} />

              <div className="flex-1 min-w-0">
                {/* Row 1: name + time */}
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {unread > 0 && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
                    <span className={`text-sm truncate ${unread > 0 ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>
                      {name}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-400 shrink-0">{time}</span>
                </div>

                {/* Row 2: preview + icons */}
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs truncate flex-1 ${unread > 0 ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                    {preview || <span className="italic text-gray-300">No messages yet</span>}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <svg className="w-3.5 h-3.5 text-gray-300 hover:text-gray-400 transition" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                    </svg>
                    <svg className="w-3.5 h-3.5 text-gray-300 hover:text-yellow-400 transition" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    {unread > 0 && (
                      <span className="bg-purple-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 leading-none">
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
