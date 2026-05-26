const express = require('express');
const axios = require('axios');
const { clearUnread } = require('../store');
const { getTokenForPlatform } = require('../utils/tokens');

const router = express.Router();

const MESSAGES_LIMIT = Math.max(Number(process.env.MESSAGES_LIMIT) || 25, 1);

function normalizeStory(story) {
  if (!story) return [];
  // story.mention — user mentioned the business in their story
  // story.reply — user replied to the business's story
  const url = story.mention?.link || story.link || null;
  const cdnUrl = story.mention?.cdnUrl || story.cdnUrl || null;
  const label = story.mention ? 'Story mention' : 'Story reply';
  return [{
    kind: 'share',
    url: cdnUrl || null,
    link: url,
    name: label,
    description: null,
  }];
}

function normalizeAttachment(raw, platform) {
  if (platform === 'instagram') {
    const type = raw.type || 'unknown';
    const payload = raw.payload || {};

    // dig URL from every known location
    const url =
      payload.url ||
      raw.url ||
      raw.image_data?.url ||
      raw.image_data?.preview_url ||
      raw.file_url ||
      null;

    if (!url && type !== 'share') {
      console.log('[att-ig] no url — type=', type, 'raw=', JSON.stringify(raw));
    }

    if (type === 'share') {
      // payload.url  = CDN thumbnail image of the shared post
      // payload.link = permalink to the Instagram post
      const thumbUrl = payload.url || null;
      const postLink = payload.link || raw.link || null;
      console.log('[att-ig-share] thumbUrl=', thumbUrl, 'postLink=', postLink, 'raw=', JSON.stringify(raw));
      return { kind: 'share', url: thumbUrl, link: postLink, name: payload.title || raw.title || null, description: payload.description || null };
    }
    // story_mention / story_reply — treat as image
    if (type === 'story_mention' || type === 'story_reply') {
      return { kind: 'image', url, link: null, name: type === 'story_mention' ? 'Story mention' : 'Story reply', description: null };
    }
    return { kind: url ? type : 'unknown', url, link: null, name: null, description: null };
  }

  // Facebook
  const imageUrl =
    raw.image_data?.url ||
    raw.image_data?.preview_url ||
    raw.video_data?.url ||
    raw.video_data?.preview_url ||
    raw.audio_data?.url ||
    raw.file_url ||
    raw.url ||
    null;

  if (!imageUrl && !raw.link && !raw.name && !raw.description) {
    console.log('[att-fb] no url — raw=', JSON.stringify(raw));
  }

  const isShare = !!(raw.link || raw.name || raw.description);
  const isVideo = !!(raw.video_data);
  const isAudio = !!(raw.audio_data);

  let kind = 'unknown';
  if (isShare) kind = 'share';
  else if (isAudio) kind = 'audio';
  else if (isVideo) kind = 'video';
  else if (imageUrl) kind = 'image';

  return {
    kind,
    url: imageUrl,
    link: raw.link || null,
    name: raw.name || null,
    description: raw.description || null,
  };
}
const FB_GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';

router.get('/:conversationId', async (req, res) => {
  const { conversationId } = req.params;
  const { platform } = req.query;

  const isInstagram = platform === 'instagram';
  const token = getTokenForPlatform(platform);
  const base = isInstagram ? IG_GRAPH_BASE : FB_GRAPH_BASE;
  // Used to detect which side of the conversation is "us"
  const myId = isInstagram
    ? process.env.INSTAGRAM_ACCOUNT_ID
    : process.env.FB_PAGE_ID;

  if (!token) {
    return res.status(500).json({ error: 'Missing access token for platform' });
  }

  const { after } = req.query;
  const cursorPart = after ? `.after(${after})` : '';
  const fields = `messages.limit(${MESSAGES_LIMIT})${cursorPart}{id,message,from,to,created_time,attachments{type,payload,name,mime_type,file_url,image_data,video_data,audio_data,link,description},story}`;

  try {
    const { data } = await axios.get(`${base}/${conversationId}`, {
      params: { fields, access_token: token },
      timeout: Number(process.env.GRAPH_TIMEOUT_MS) || 90000,
    });

    const messages = (data.messages?.data || [])
      .map((m) => {
        const rawAtts = m.attachments?.data || [];
        const storyAtts = normalizeStory(m.story);
        const attachments = [
          ...rawAtts.map((a) => normalizeAttachment(a, platform)),
          ...storyAtts,
        ];

        // Log messages that still have nothing renderable
        if (!m.message && rawAtts.length === 0 && !m.story) {
          console.log('[empty-msg] id=', m.id, 'full=', JSON.stringify(m));
        }

        return {
          id: m.id,
          text: m.message,
          from: m.from,
          to: m.to,
          created_time: m.created_time,
          direction: m.from?.id === myId ? 'sent' : 'received',
          attachments,
        };
      })
      .sort((a, b) => new Date(a.created_time) - new Date(b.created_time));

    if (platform && !after) clearUnread(platform, conversationId);

    const paging = data.messages?.paging || {};
    res.json({
      messages,
      cursor_after: paging.cursors?.after || null,
      has_more: !!paging.next,
    });
  } catch (err) {
    const message =
      err.response?.data?.error?.message || err.message || 'API error';
    console.error('Messages error:', message);
    res.status(err.response?.status || 500).json({ error: message });
  }
});

module.exports = router;
