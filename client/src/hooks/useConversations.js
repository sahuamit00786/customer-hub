import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { supabase } from '../lib/supabase';

const POLL_INTERVAL = 30000;

function getMyId(platform) {
  return platform === 'instagram'
    ? import.meta.env.VITE_IG_ACCOUNT_ID
    : import.meta.env.VITE_PAGE_ID;
}

async function upsertConversations(conversations) {
  if (!conversations.length) return;
  const rows = conversations.map((c) => {
    const myId = getMyId(c.platform);
    const customer = c.participants?.find((p) => String(p.id) !== String(myId)) || c.participants?.[0];
    return {
      id: c.id,
      platform: c.platform,
      participant_name: customer?.name || null,
      sender_id: customer?.id ? String(customer.id) : null,
      updated_at: new Date().toISOString(),
    };
  });
  const { error } = await supabase
    .from('conversation_meta')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: false });
  if (error) console.warn('[supabase] conversation_meta upsert:', error.message);
}

// After upsert, find any conversations not yet classified and send them for classification
async function backfillUnclassified(conversations) {
  if (!conversations.length) return;

  const ids = conversations.map((c) => c.id);
  const { data: existing } = await supabase
    .from('conversation_meta')
    .select('id, classified_at')
    .in('id', ids);

  const classifiedIds = new Set((existing || []).filter((r) => r.classified_at).map((r) => r.id));
  const unclassified = conversations.filter((c) => !classifiedIds.has(c.id) && c.last_message?.text);

  if (!unclassified.length) return;
  console.log(`[backfill] ${unclassified.length} unclassified conversation(s) — queuing`);

  // Process sequentially with 300ms gap to avoid hammering the LLM
  for (const conv of unclassified) {
    const myId = getMyId(conv.platform);
    const customer = conv.participants?.find((p) => String(p.id) !== String(myId)) || conv.participants?.[0];
    try {
      await api.post('/api/triage', {
        conversationId: conv.id,
        platform: conv.platform,
        message: conv.last_message.text,
        senderId: customer?.id ? String(customer.id) : conv.id,
      });
    } catch (e) {
      console.warn('[backfill] triage error for', conv.id, e.message);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

export function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [partialErrors, setPartialErrors] = useState([]);
  const hasLoaded = useRef(false);

  const fetchConversations = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true);
    try {
      const { data } = await api.get('/api/conversations');
      const convs = data.conversations || [];
      setConversations(convs);
      setPartialErrors(Array.isArray(data.errors) ? data.errors : []);
      setError(null);
      hasLoaded.current = true;
      await upsertConversations(convs);
      backfillUnclassified(convs); // fire-and-forget, don't block UI
    } catch (err) {
      setPartialErrors([]);
      setError(
        err.response?.data?.error || err.message || 'Failed to load conversations'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchConversations();
    const interval = setInterval(fetchConversations, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchConversations]);

  return {
    conversations,
    loading,
    error,
    partialErrors,
    refetch: fetchConversations,
  };
}
