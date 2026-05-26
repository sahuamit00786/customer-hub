import PlatformBadge from './PlatformBadge';

function getProfilePic(conversation) {
  const myId = conversation.platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
  const other = conversation.participants?.find((p) => String(p.id) !== String(myId));
  return other?.profile_pic_url || null;
}

function Avatar({ conversation, size = 10 }) {
  const pic = getProfilePic(conversation);
  const name = getParticipantName(conversation);
  const letter = name.charAt(0).toUpperCase();

  if (pic) {
    return (
      <img
        src={pic}
        alt={name}
        className={`w-${size} h-${size} rounded-full shrink-0 object-cover`}
      />
    );
  }

  return (
    <div
      className={`w-${size} h-${size} rounded-full flex items-center justify-center shrink-0 font-semibold text-sm ${
        conversation.platform === 'facebook'
          ? 'bg-blue-600/30 text-blue-300'
          : 'bg-gradient-to-br from-purple-600/30 to-pink-500/30 text-pink-300'
      }`}
    >
      {letter}
    </div>
  );
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = now - d;
  if (diff < 86400000) {
    return d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getParticipantName(conversation) {
  const myId = conversation.platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
  const other = conversation.participants?.find((p) => String(p.id) !== String(myId));
  if (other?.name) return other.name;
  if (other?.id) return other.id;
  if (conversation.platform === 'instagram' && conversation.id) {
    return `IG · ${String(conversation.id).slice(-8)}`;
  }
  return 'Unknown';
}

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
];

export default function Sidebar({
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
  const filtered =
    platformFilter === 'all'
      ? conversations
      : conversations.filter((c) => c.platform === platformFilter);

  return (
    <aside className="w-80 md:w-96 flex flex-col bg-gray-900 text-white shrink-0">
      <div className="p-4 border-b border-gray-700">
        {partialErrors.length > 0 && (
          <div className="mb-3 rounded-lg bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-amber-100/95 text-[11px] leading-snug space-y-2">
            {partialErrors.map((e) => (
              <div key={e.platform}>
                <span className="font-semibold capitalize">{e.platform}</span>
                {e.hint ? (
                  <p className="mt-0.5 text-amber-100/80">{e.hint}</p>
                ) : (
                  <p className="mt-0.5 text-amber-100/70">{e.error}</p>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onFilterChange(tab.id)}
              className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium transition ${
                platformFilter === tab.id
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              {tab.label}
              <span className="ml-1 text-gray-500">
                ({counts[tab.id] ?? 0})
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && (
          <p className="p-4 text-gray-500 text-sm text-center">Loading...</p>
        )}
        {error && (
          <p className="p-4 text-red-400 text-sm text-center">{error}</p>
        )}
        {!loading && !error && filtered.length === 0 && (
          <p className="p-4 text-gray-500 text-sm text-center">
            No conversations
          </p>
        )}
        {filtered.map((conv) => {
          const isSelected = conv.id === selectedId;
          const unread = conv.unread_count || 0;

          return (
            <button
              key={`${conv.platform}-${conv.id}`}
              onClick={() => onSelect(conv)}
              className={`w-full text-left px-4 py-3 flex gap-3 border-b border-gray-800 transition hover:bg-gray-800 ${
                isSelected ? 'bg-gray-800 border-l-4 border-l-blue-500' : ''
              }`}
            >
              <Avatar conversation={conv} size={10} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate text-sm">
                    {getParticipantName(conv)}
                  </span>
                  <span className="text-xs text-gray-500 shrink-0">
                    {formatTime(conv.updated_time)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <PlatformBadge platform={conv.platform} />
                  {unread > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs rounded-full px-1.5 min-w-[1.25rem] text-center">
                      {unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
