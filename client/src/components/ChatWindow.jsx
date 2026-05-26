import { useEffect, useRef, useState, useCallback } from 'react';
import PlatformBadge from './PlatformBadge';
import MessageBubble from './MessageBubble';
import ReplyBox from './ReplyBox';
import { proxyImg } from '../utils/imgProxy';

function getParticipantName(conversation, messages, pageId) {
  const other = conversation?.participants?.find((p) => p.id !== pageId);
  if (other?.name || other?.id) return other.name || other.id;
  const peer = inferPeerFromMessages(messages, pageId);
  return peer?.name || peer?.id || 'Conversation';
}

function getRecipientId(conversation, messages, pageId) {
  const other = conversation?.participants?.find((p) => p.id !== pageId);
  if (other?.id) return other.id;
  return inferPeerFromMessages(messages, pageId)?.id;
}

function getProfilePic(conversation, pageId) {
  const other = conversation?.participants?.find((p) => p.id !== pageId);
  return other?.profile_pic_url || null;
}

function inferPeerFromMessages(messages, myId) {
  if (!messages?.length || !myId) return null;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    const fromId = m.from?.id;
    if (fromId && String(fromId) !== String(myId)) {
      return { id: fromId, name: m.from?.name };
    }
  }
  return null;
}

function Spinner({ size = 5 }) {
  return (
    <svg
      className={`w-${size} h-${size} animate-spin text-purple-400`}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function MessageSkeleton({ isSent }) {
  return (
    <div className={`flex mb-4 gap-2 items-end ${isSent ? 'justify-end' : 'justify-start'}`}>
      {!isSent && (
        <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
      )}
      <div className={`flex flex-col gap-1 ${isSent ? 'items-end' : 'items-start'}`}>
        <div className={`h-9 rounded-2xl bg-gray-200 animate-pulse ${isSent ? 'w-40' : 'w-52'}`} />
        <div className="h-3 w-16 rounded bg-gray-100 animate-pulse mt-0.5" />
      </div>
    </div>
  );
}

function SkeletonList() {
  const pattern = [false, true, false, false, true, true, false, true];
  return (
    <div className="px-6 py-4">
      {pattern.map((isSent, i) => (
        <MessageSkeleton key={i} isSent={isSent} />
      ))}
    </div>
  );
}

export default function ChatWindow({
  conversation,
  messages,
  loading,
  loadingMore,
  hasMore,
  loadMore,
  error,
  onReplySent,
}) {
  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const prevScrollHeight = useRef(0);
  const didLoadMore = useRef(false);
  const [replyTo, setReplyTo] = useState(null);

  // Scroll to bottom only on initial load or new incoming message, not after loadMore
  useEffect(() => {
    if (!loadingMore && !didLoadMore.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loadingMore]);

  // Restore scroll position after loading older messages
  useEffect(() => {
    if (!loadingMore && scrollRef.current && prevScrollHeight.current) {
      const newScrollHeight = scrollRef.current.scrollHeight;
      scrollRef.current.scrollTop = newScrollHeight - prevScrollHeight.current;
      prevScrollHeight.current = 0;
      didLoadMore.current = false;
    }
  }, [loadingMore, messages]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || loadingMore || !hasMore) return;
    if (el.scrollTop < 80) {
      prevScrollHeight.current = el.scrollHeight;
      didLoadMore.current = true;
      loadMore();
    }
  }, [loadingMore, hasMore, loadMore]);

  useEffect(() => {
    setReplyTo(null);
  }, [conversation?.id]);

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 text-gray-400">
        <p>Select a conversation to start messaging</p>
      </div>
    );
  }

  const platform = conversation.platform;
  const myId = platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
  const displayName = getParticipantName(conversation, messages, myId);
  const recipientId = getRecipientId(conversation, messages, myId);
  const profilePic = getProfilePic(conversation, myId);

  return (
    <div className="flex-1 flex flex-col bg-gray-50 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 bg-white border-b border-gray-200 shadow-sm">
        {profilePic ? (
          <img src={proxyImg(profilePic)} alt={displayName} className="w-10 h-10 rounded-full object-cover shrink-0" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-semibold shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h2 className="font-semibold text-gray-900">{displayName}</h2>
          <PlatformBadge platform={platform} />
        </div>
      </div>

      {/* Message area */}
      {loading ? (
        <SkeletonList />
      ) : (
        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto">
          {/* Load-more spinner pinned at top */}
          {loadingMore && (
            <div className="flex justify-center py-3">
              <Spinner size={5} />
            </div>
          )}

          {/* End of history label */}
          {!loadingMore && !hasMore && messages.length > 0 && (
            <p className="text-center text-gray-300 text-xs py-3">Beginning of conversation</p>
          )}

          <div className="px-6 py-4">
            {error && (
              <p className="text-center text-red-500 text-sm mb-4">{error}</p>
            )}
            {!error && messages.length === 0 && (
              <p className="text-center text-gray-400 text-sm">No messages yet</p>
            )}
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                platform={platform}
                participants={conversation.participants || []}
                recipientId={recipientId}
                onReply={(m) => setReplyTo({ id: m.id, text: m.text, from: m.from?.name || m.from?.id || 'them' })}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        </div>
      )}

      <ReplyBox
        platform={platform}
        recipientId={recipientId}
        onSent={() => { setReplyTo(null); onReplySent(); }}
        disabled={!recipientId}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(null)}
      />
    </div>
  );
}
