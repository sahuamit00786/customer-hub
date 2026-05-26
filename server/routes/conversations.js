const express = require('express');
const { getUnreadCount } = require('../store');
const { getTokenForPlatform } = require('../utils/tokens');
const { hintForConversationError } = require('../utils/conversationHints');
const { graphGet } = require('../utils/graphClient');

const router = express.Router();
const FB_GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';

function extractLastMessage(conv) {
  const msg = conv.messages?.data?.[0] || null;
  const text = conv.snippet || msg?.message || '';
  const created_time = msg?.created_time || conv.updated_time || null;
  return text ? { text, created_time } : null;
}

function mapFbConversationRows(data, label) {
  return (data.data || []).map((conv) => ({
    id: conv.id,
    updated_time: conv.updated_time,
    participants: (conv.participants?.data || []).map((p) => ({
      id: p.id,
      name: p.name || null,
      profile_pic_url: p.picture?.data?.url || null,
    })),
    platform: label,
    unread_count: getUnreadCount(label, conv.id),
    last_message: extractLastMessage(conv),
  }));
}

function mapIgConversationRows(data) {
  return (data.data || []).map((conv) => ({
    id: conv.id,
    updated_time: conv.updated_time || null,
    participants: (conv.participants?.data || []).map((p) => ({
      id: p.id,
      name: p.name || p.username || null,
      profile_pic_url: p.profile_pic_url || p.profile_pic || null,
    })),
    platform: 'instagram',
    unread_count: getUnreadCount('instagram', conv.id),
    last_message: extractLastMessage(conv),
  }));
}

/** Max conversations fetched per platform. Env: CONVERSATIONS_LIMIT (default 10, max 25) */
const CONVERSATIONS_LIMIT = Math.min(
  Math.max(Number(process.env.CONVERSATIONS_LIMIT) || 10, 1),
  25
);

async function fetchIgParticipantPic(userId, token) {
  try {
    const data = await graphGet(
      `${IG_GRAPH_BASE}/${userId}`,
      { fields: 'profile_pic,name', access_token: token },
      { maxRetries: 0, logRetries: false, timeout: 8000 }
    );
    console.log(`[ig-pic] userId=${userId} profile_pic=`, data.profile_pic || 'null');
    return data.profile_pic || null;
  } catch (err) {
    console.log(`[ig-pic] userId=${userId} error=`, err.response?.data?.error?.message || err.message);
    return null;
  }
}

async function enrichIgProfilePics(conversations, token, myId) {
  const missing = [];
  for (const conv of conversations) {
    for (const p of conv.participants) {
      if (!p.profile_pic_url && String(p.id) !== String(myId)) {
        missing.push(p);
      }
    }
  }
  if (!missing.length) return conversations;

  const unique = [...new Map(missing.map((p) => [p.id, p])).values()];
  const results = await Promise.allSettled(
    unique.map(async (p) => ({ id: p.id, pic: await fetchIgParticipantPic(p.id, token) }))
  );
  const picMap = {};
  results.forEach((r) => { if (r.status === 'fulfilled' && r.value.pic) picMap[r.value.id] = r.value.pic; });

  return conversations.map((conv) => ({
    ...conv,
    participants: conv.participants.map((p) => ({
      ...p,
      profile_pic_url: p.profile_pic_url || picMap[p.id] || null,
    })),
  }));
}

async function fetchInstagramConversations(token) {
  const lim = CONVERSATIONS_LIMIT;
  const limits = [...new Set([lim, Math.min(3, lim), 1].filter((n) => n >= 1))].sort(
    (a, b) => b - a
  );

  let lastErr;
  for (const limit of limits) {
    try {
      const data = await graphGet(
        `${IG_GRAPH_BASE}/me/conversations`,
        {
          fields: 'id,updated_time,snippet,participants{id,name,username,profile_pic},messages.limit(1){message,created_time}',
          limit,
          access_token: token,
        },
        {
          maxRetries: 0,
          logRetries: false,
          timeout:
            Number(process.env.IG_GRAPH_TIMEOUT_MS) ||
            Math.max(Number(process.env.GRAPH_TIMEOUT_MS) || 90000, 120000),
        }
      );
      const conversations = mapIgConversationRows(data);
      const myId = process.env.INSTAGRAM_ACCOUNT_ID;
      return await enrichIgProfilePics(conversations, token, myId);
    } catch (err) {
      lastErr = err;
      const msg = (err.response?.data?.error?.message || err.message || '').toLowerCase();
      const isOverload =
        msg.includes('reduce the amount') ||
        msg.includes('unknown error occurred') ||
        err.response?.status === 500 ||
        err.response?.status === 503 ||
        err.response?.data?.error?.code === 1;
      if (!isOverload) throw err;
    }
  }
  throw lastErr;
}

async function fetchFbParticipantPic(userId, token) {
  try {
    const data = await graphGet(
      `${FB_GRAPH_BASE}/${userId}/picture`,
      { redirect: false, type: 'normal', access_token: token },
      { maxRetries: 0, logRetries: false, timeout: 8000 }
    );
    return (!data.data?.is_silhouette && data.data?.url) ? data.data.url : null;
  } catch {
    return null;
  }
}

async function enrichFbProfilePics(conversations, token, pageId) {
  const missing = [];
  for (const conv of conversations) {
    for (const p of conv.participants) {
      if (!p.profile_pic_url && String(p.id) !== String(pageId)) missing.push(p);
    }
  }
  if (!missing.length) return conversations;

  const unique = [...new Map(missing.map((p) => [p.id, p])).values()];
  const results = await Promise.allSettled(
    unique.map(async (p) => ({ id: p.id, pic: await fetchFbParticipantPic(p.id, token) }))
  );
  const picMap = {};
  results.forEach((r) => { if (r.status === 'fulfilled' && r.value.pic) picMap[r.value.id] = r.value.pic; });

  return conversations.map((conv) => ({
    ...conv,
    participants: conv.participants.map((p) => ({
      ...p,
      profile_pic_url: p.profile_pic_url || picMap[p.id] || null,
    })),
  }));
}

async function fetchFacebookConversations(pageId, token) {
  const data = await graphGet(
    `${FB_GRAPH_BASE}/${pageId}/conversations`,
    {
      platform: 'messenger',
      fields: 'id,updated_time,snippet,participants{id,name,picture},messages.limit(1){message,created_time}',
      limit: CONVERSATIONS_LIMIT,
      access_token: token,
    },
    { maxRetries: 2 }
  );
  const conversations = mapFbConversationRows(data, 'facebook');
  return await enrichFbProfilePics(conversations, token, pageId);
}

async function fetchOnePlatform(p, pageId) {
  const label = p === 'messenger' ? 'facebook' : 'instagram';
  const token = getTokenForPlatform(label);

  try {
    if (label === 'instagram') {
      return await fetchInstagramConversations(token);
    }
    return await fetchFacebookConversations(pageId, token);
  } catch (err) {
    const message = err.response?.data?.error?.message || err.message;
    const hint = hintForConversationError(label, message);
    const code = err.response?.data?.error?.code;
    const subcode = err.response?.data?.error?.error_subcode;
    const type = err.response?.data?.error?.type;
    console.error(`[${label}] conversations error — HTTP ${err.response?.status || '?'} | code=${code} subcode=${subcode} type=${type}`);
    console.error(`[${label}] message:`, message);
    if (err.response?.data) console.error(`[${label}] full response:`, JSON.stringify(err.response.data));
    if (hint) console.error(`[${label}] hint:`, hint);
    return { platform: label, error: message, hint, conversations: [] };
  }
}

router.get('/', async (req, res) => {
  const { platform } = req.query;
  const pageId = process.env.FB_PAGE_ID;
  if (!pageId || !process.env.FB_PAGE_ACCESS_TOKEN) {
    return res.status(500).json({
      error: 'Missing FB_PAGE_ID or FB_PAGE_ACCESS_TOKEN in .env',
    });
  }

  const platforms =
    platform === 'facebook'
      ? ['messenger']
      : platform === 'instagram'
        ? ['instagram']
        : ['messenger', 'instagram'];

  try {
    // Run Instagram after Messenger — IG endpoint can be slow
    const results =
      platforms.length === 2
        ? [
            await fetchOnePlatform(platforms[0], pageId),
            await fetchOnePlatform(platforms[1], pageId),
          ]
        : await Promise.all(platforms.map((p) => fetchOnePlatform(p, pageId)));

    const errors = results
      .filter((r) => r.error)
      .map((r) => ({ platform: r.platform, error: r.error, hint: r.hint }));

    const conversations = results
      .flatMap((r) => (Array.isArray(r) ? r : r.conversations || []))
      .filter((c) => c.id)
      .sort((a, b) => {
        const tb = new Date(b.updated_time || 0).getTime();
        const ta = new Date(a.updated_time || 0).getTime();
        if (tb !== ta) return tb - ta;
        return String(b.id).localeCompare(String(a.id));
      });

    res.json({ conversations, errors: errors.length ? errors : undefined });
  } catch (err) {
    const message =
      err.response?.data?.error?.message || err.message || 'API error';
    console.error('Conversations error:', message);
    res.status(err.response?.status || 500).json({ error: message });
  }
});

module.exports = router;
