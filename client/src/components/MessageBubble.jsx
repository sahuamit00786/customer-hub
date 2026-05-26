import { useState } from 'react';
import api from '../api';
import { proxyImg } from '../utils/imgProxy';

const URL_RE = /(https?:\/\/[^\s<>"]+)/g;

const REACTIONS = [
  { emoji: '❤️', value: 'love' },
  { emoji: '😂', value: 'haha' },
  { emoji: '😮', value: 'wow' },
  { emoji: '😢', value: 'sad' },
  { emoji: '😠', value: 'angry' },
  { emoji: '👍', value: 'like' },
];

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function LinkedText({ text, isSent }) {
  if (!text) return null;
  const parts = text.split(URL_RE);
  return (
    <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
      {parts.map((part, i) =>
        URL_RE.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline decoration-1 underline-offset-2 hover:opacity-80 transition-opacity ${
              isSent ? 'text-white/90' : 'text-purple-600'
            }`}
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </p>
  );
}

function ShareModal({ item, onClose }) {
  const { url, link, name, description } = item;
  const isStory = name === 'Story mention' || name === 'Story reply';
  const label = isStory ? name : 'Instagram Post';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full mx-4 overflow-hidden"
        style={{ maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* IG gradient header */}
        <div className="flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400">
          <svg className="w-5 h-5 text-white shrink-0" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
          </svg>
          <span className="text-white text-sm font-semibold">{label}</span>
          <button
            onClick={onClose}
            className="ml-auto w-7 h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition"
          >
            <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Media */}
        {url ? (
          <img src={url} alt={name || 'media'} className="w-full max-h-[55vh] object-contain bg-gray-950" />
        ) : (
          <div className="w-full h-44 bg-gradient-to-br from-purple-50 to-pink-50 flex flex-col items-center justify-center gap-2 text-gray-400">
            <svg className="w-10 h-10 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span className="text-xs">{isStory ? 'Story content unavailable' : 'Preview unavailable'}</span>
          </div>
        )}

        {/* Info */}
        <div className="p-4 space-y-1">
          {description && <p className="text-gray-600 text-sm leading-relaxed">{description}</p>}
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 transition"
            >
              {isStory ? 'View Story on Instagram' : 'Open on Instagram'}
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          ) : (
            <p className="text-xs text-gray-400 text-center mt-2">No link available for this {isStory ? 'story' : 'post'}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function MediaModal({ item, onClose }) {
  const { kind, url, link, name, description } = item;

  if (kind === 'share') return <ShareModal item={item} onClose={onClose} />;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-black/10 hover:bg-black/20 transition z-10"
        >
          <svg className="w-4 h-4 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        {url && (
          kind === 'video' ? (
            <video src={url} controls className="w-full max-h-[60vh] bg-gray-100" />
          ) : kind === 'audio' ? (
            <div className="p-6"><audio src={url} controls className="w-full" /></div>
          ) : (
            <img src={url} alt={name || 'attachment'} className="w-full max-h-[60vh] object-contain bg-gray-100" />
          )
        )}

        {(name || description || link) && (
          <div className="p-4">
            {name && <p className="font-semibold text-gray-900 text-sm">{name}</p>}
            {description && <p className="text-gray-500 text-sm mt-1">{description}</p>}
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-3 text-sm text-purple-600 hover:underline font-medium"
              >
                Open post
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}
          </div>
        )}

        {!url && !name && !description && link && (
          <div className="p-6 text-center">
            <a href={link} target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline text-sm">
              Open post
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function Attachment({ item, isSent, onOpen }) {
  const { kind, url, link, name, description } = item;

  if (kind === 'unknown') {
    console.warn('[Attachment] unknown kind:', item);
    return null;
  }

  if (kind === 'audio') {
    return (
      <div className="mt-1">
        <audio src={url} controls className="max-w-[260px]" />
      </div>
    );
  }

  if (kind === 'video') {
    return (
      <button
        onClick={() => onOpen(item)}
        className="mt-1 block rounded-xl overflow-hidden hover:opacity-90 transition-opacity focus:outline-none"
      >
        <video src={url} className="max-w-[220px] max-h-[220px] rounded-xl object-cover" />
      </button>
    );
  }

  if (kind === 'share') {
    return (
      <button
        onClick={() => onOpen(item)}
        className={`mt-1 flex gap-2 rounded-2xl overflow-hidden border text-left w-[240px] hover:opacity-90 transition-opacity focus:outline-none ${
          isSent ? 'border-white/20 bg-white/10' : 'border-gray-200 bg-white shadow-sm'
        }`}
      >
        {url && <img src={url} alt="" className="w-20 h-20 object-cover shrink-0" />}
        <div className="p-2.5 min-w-0 flex flex-col justify-center">
          {name && (
            <p className={`text-xs font-semibold line-clamp-2 ${isSent ? 'text-white' : 'text-gray-800'}`}>{name}</p>
          )}
          {description && (
            <p className={`text-xs mt-0.5 line-clamp-2 ${isSent ? 'text-white/70' : 'text-gray-500'}`}>{description}</p>
          )}
          <p className={`text-xs mt-1 font-medium ${isSent ? 'text-white/70' : 'text-purple-500'}`}>
            {name || description ? 'View post →' : 'Shared post · tap to view'}
          </p>
        </div>
      </button>
    );
  }

  if (url) {
    return (
      <button
        onClick={() => onOpen(item)}
        className="mt-1 block rounded-xl overflow-hidden hover:opacity-90 transition-opacity focus:outline-none"
      >
        <img src={url} alt="attachment" className="max-w-[220px] max-h-[220px] object-cover rounded-xl" />
      </button>
    );
  }

  return null;
}

function ReactionPicker({ onPick, onClose, isSent }) {
  return (
    <div
      className={`absolute top-1/2 -translate-y-1/2 z-20 bg-white rounded-2xl shadow-xl border border-gray-100 px-2 py-1.5 flex gap-0.5 ${
        isSent ? 'right-full mr-2' : 'left-full ml-2'
      }`}
      onMouseLeave={onClose}
    >
      {REACTIONS.map((r) => (
        <button
          key={r.value}
          onClick={() => { onPick(r.value); onClose(); }}
          className="w-8 h-8 flex items-center justify-center text-lg hover:scale-125 transition-transform rounded-full hover:bg-gray-50"
          title={r.value}
        >
          {r.emoji}
        </button>
      ))}
    </div>
  );
}

export default function MessageBubble({ message, platform, participants = [], recipientId, onReply }) {
  const [modalItem, setModalItem] = useState(null);
  const [showPicker, setShowPicker] = useState(false);
  const [localReaction, setLocalReaction] = useState(null);

  const isSent = message.direction === 'sent';
  const senderName = message.from?.name || message.from?.username || message.from?.id || '';
  const senderPic = !isSent
    ? participants.find((p) => String(p.id) === String(message.from?.id))?.profile_pic_url || null
    : null;

  const hasText = !!message.text?.trim();
  const attachments = message.attachments || [];
  const hasRenderableContent = hasText || attachments.some((a) => a.kind !== 'unknown' && (a.url || a.link));

  const handleReact = async (reaction) => {
    if (!recipientId) return;
    setLocalReaction(reaction);
    try {
      await api.post('/api/react', {
        platform,
        recipient_id: recipientId,
        message_id: message.id,
        reaction,
      });
    } catch (err) {
      console.error('React failed:', err.response?.data?.error || err.message);
      setLocalReaction(null);
    }
  };

  const reactionEmoji = localReaction
    ? REACTIONS.find((r) => r.value === localReaction)?.emoji
    : null;

  return (
    <>
      <div
        className={`flex mb-3 gap-2 items-end group ${isSent ? 'justify-end' : 'justify-start'}`}
        onMouseLeave={() => setShowPicker(false)}
      >
        {/* Avatar — received only */}
        {!isSent && (
          senderPic ? (
            <img src={proxyImg(senderPic)} alt={senderName} className="w-8 h-8 rounded-full object-cover shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-xs font-bold shrink-0">
              {senderName.charAt(0).toUpperCase() || '?'}
            </div>
          )
        )}

        <div className={`flex flex-col gap-0.5 max-w-[72%] ${isSent ? 'items-end' : 'items-start'}`}>
          {!isSent && senderName && (
            <span className="text-[11px] text-gray-400 px-1">{senderName}</span>
          )}

          {/* Bubble + absolutely-positioned action buttons (no layout shift) */}
          <div className="relative">
            {/* Action buttons — float outside bubble, never shift layout */}
            <div className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 ${
              isSent ? 'right-full pr-2' : 'left-full pl-2'
            }`}>
              {isSent ? (
                <>
                  <button
                    onClick={() => onReply?.(message)}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-500 transition"
                    title="Reply"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 17 4 12 9 7" />
                      <path d="M20 18v-2a4 4 0 00-4-4H4" />
                    </svg>
                  </button>
                  <div className="relative">
                    <button
                      onClick={() => setShowPicker((v) => !v)}
                      className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-500 transition"
                      title="React"
                    >
                      <span className="text-sm leading-none">😊</span>
                    </button>
                    {showPicker && (
                      <ReactionPicker onPick={handleReact} onClose={() => setShowPicker(false)} isSent={isSent} />
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="relative">
                    <button
                      onClick={() => setShowPicker((v) => !v)}
                      className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-500 transition"
                      title="React"
                    >
                      <span className="text-sm leading-none">😊</span>
                    </button>
                    {showPicker && (
                      <ReactionPicker onPick={handleReact} onClose={() => setShowPicker(false)} isSent={isSent} />
                    )}
                  </div>
                  <button
                    onClick={() => onReply?.(message)}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-500 transition"
                    title="Reply"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 17 4 12 9 7" />
                      <path d="M20 18v-2a4 4 0 00-4-4H4" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            {/* Bubble content */}
            <div className={`flex flex-col gap-1 ${isSent ? 'items-end' : 'items-start'}`}>
              {hasText && (
                <div className={`rounded-2xl px-4 py-2.5 shadow-sm ${
                  isSent
                    ? 'bg-gradient-to-br from-purple-600 to-pink-500 text-white'
                    : 'bg-white text-gray-900 border border-gray-200'
                }`}>
                  <LinkedText text={message.text} isSent={isSent} />
                </div>
              )}
              {attachments.map((att, i) => (
                <Attachment key={i} item={att} isSent={isSent} onOpen={setModalItem} />
              ))}
              {/* Fallback for attachment-only messages with no renderable content */}
              {!hasRenderableContent && (
                <div className={`rounded-2xl px-4 py-2.5 shadow-sm flex items-center gap-2 ${
                  isSent
                    ? 'bg-gradient-to-br from-purple-600 to-pink-500 text-white/80'
                    : 'bg-white text-gray-400 border border-gray-200'
                }`}>
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                  </svg>
                  <span className="text-xs">Attachment</span>
                </div>
              )}
              {reactionEmoji && (
                <span className="text-base -mt-1 cursor-pointer" title={reactionEmoji}>
                  {reactionEmoji}
                </span>
              )}
            </div>
          </div>

          <span className="text-[10px] text-gray-400 px-1">
            {formatTime(message.created_time)}
          </span>
        </div>
      </div>

      {modalItem && <MediaModal item={modalItem} onClose={() => setModalItem(null)} />}
    </>
  );
}
