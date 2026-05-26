import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { supabase } from '../lib/supabase';

async function upsertMessages(conversationId, platform, messages) {
  if (!messages.length) return;
  const rows = messages.map((m) => ({
    id: m.id,
    conversation_id: conversationId,
    platform,
    from_id: m.from?.id || null,
    from_name: m.from?.name || null,
    message: m.message || null,
    created_time: m.created_time || null,
    attachments: m.attachments?.length ? JSON.stringify(m.attachments) : null,
  }));
  const { error } = await supabase.from('messages').upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) console.warn('[supabase] messages upsert:', error.message);
}

export function useMessages(conversationId, platform) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [cursorAfter, setCursorAfter] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const latestConvId = useRef(conversationId);
  const isInitialLoad = useRef(true);
  latestConvId.current = conversationId;

  // Reset initial-load flag when conversation changes
  useEffect(() => {
    isInitialLoad.current = true;
  }, [conversationId]);

  const fetchMessages = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      setCursorAfter(null);
      setHasMore(false);
      return;
    }
    if (isInitialLoad.current) setLoading(true);
    try {
      const { data } = await api.get(`/api/messages/${conversationId}`, {
        params: { platform },
      });
      if (latestConvId.current !== conversationId) return;
      const msgs = data.messages || [];
      setMessages(msgs);
      setCursorAfter(data.cursor_after || null);
      setHasMore(data.has_more || false);
      setError(null);
      isInitialLoad.current = false;
      upsertMessages(conversationId, platform, msgs);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [conversationId, platform]);

  const loadMore = useCallback(async () => {
    if (!conversationId || !cursorAfter || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get(`/api/messages/${conversationId}`, {
        params: { platform, after: cursorAfter },
      });
      if (latestConvId.current !== conversationId) return;
      const older = data.messages || [];
      setMessages((prev) => [...older, ...prev]);
      setCursorAfter(data.cursor_after || null);
      setHasMore(data.has_more || false);
      upsertMessages(conversationId, platform, older);
    } catch (err) {
      console.error('loadMore error:', err.message);
    } finally {
      setLoadingMore(false);
    }
  }, [conversationId, platform, cursorAfter, loadingMore]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  return { messages, loading, loadingMore, hasMore, error, refetch: fetchMessages, loadMore, setMessages };
}
