import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import NavBar from './components/NavBar';
import ConversationList from './components/ConversationList';
import ChatWindow from './components/ChatWindow';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import { useConversations } from './hooks/useConversations';
import { useMessages } from './hooks/useMessages';
import { supabase } from './lib/supabase';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [activeNav, setActiveNav] = useState(() => localStorage.getItem('activeNav') || 'inbox');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const convRefetchTimer = useRef(null);

  const {
    conversations,
    loading: convLoading,
    error: convError,
    partialErrors: convPartialErrors,
    refetch: refetchConversations,
  } = useConversations();

  const {
    messages,
    loading: msgLoading,
    loadingMore: msgLoadingMore,
    hasMore: msgHasMore,
    loadMore: msgLoadMore,
    error: msgError,
    refetch: refetchMessages,
  } = useMessages(selected?.id, selected?.platform);

  const selectedRef = useRef(selected);
  const refetchMessagesRef = useRef(refetchMessages);
  selectedRef.current = selected;
  refetchMessagesRef.current = refetchMessages;

  useEffect(() => {
    const socket = io(SOCKET_URL);

    const onNewMessage = (payload) => {
      if (convRefetchTimer.current) clearTimeout(convRefetchTimer.current);
      convRefetchTimer.current = setTimeout(() => {
        convRefetchTimer.current = null;
        refetchConversations();
      }, 2000);

      const sel = selectedRef.current;
      if (
        sel &&
        (payload.conversationId === sel.id || payload.senderId === sel.id)
      ) {
        refetchMessagesRef.current();
      }
    };

    socket.on('new_message', onNewMessage);
    return () => {
      socket.off('new_message', onNewMessage);
      socket.disconnect();
      if (convRefetchTimer.current) clearTimeout(convRefetchTimer.current);
    };
  }, [refetchConversations]);

  const handleReplySent = () => {
    refetchMessages();
    refetchConversations();
    if (selected?.id) {
      supabase.from('conversation_meta')
        .upsert({ id: selected.id, platform: selected.platform || 'unknown', status: 'Replied' }, { onConflict: 'id' })
        .then();
    }
  };

  const displayCounts = {
    all: conversations.length,
    facebook: conversations.filter((c) => c.platform === 'facebook').length,
    instagram: conversations.filter((c) => c.platform === 'instagram').length,
  };

  const handleOpenFromDashboard = (conv) => {
    setSelected(conv);
    setActiveNav('inbox');
  };

  return (
    <div className="h-screen flex overflow-hidden">
      <NavBar active={activeNav} onActiveChange={(v) => { setActiveNav(v); localStorage.setItem('activeNav', v); }} unreadCount={conversations.reduce((s, c) => s + (c.unread_count || 0), 0)} />

      {activeNav === 'dashboard' ? (
        <Dashboard
          conversations={conversations}
          loading={convLoading}
          onOpenConversation={handleOpenFromDashboard}
        />
      ) : activeNav === 'settings' ? (
        <Settings />
      ) : (
        <>
          <ConversationList
            conversations={conversations}
            selectedId={selected?.id}
            onSelect={setSelected}
            platformFilter={platformFilter}
            onFilterChange={setPlatformFilter}
            counts={displayCounts}
            loading={convLoading}
            error={convError}
            partialErrors={convPartialErrors}
          />
          <ChatWindow
            conversation={selected}
            messages={messages}
            loading={msgLoading}
            loadingMore={msgLoadingMore}
            hasMore={msgHasMore}
            loadMore={msgLoadMore}
            error={msgError}
            onReplySent={handleReplySent}
          />
        </>
      )}
    </div>
  );
}
