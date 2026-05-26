const express = require('express');
const axios = require('axios');
const { getTokenForPlatform } = require('../utils/tokens');

const router = express.Router();
const FB_GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';

// Supported IG reactions: love, haha, wow, sad, angry, like
router.post('/', async (req, res) => {
  const { platform, recipient_id, message_id, reaction } = req.body;

  if (!recipient_id || !message_id || !reaction) {
    return res.status(400).json({ error: 'recipient_id, message_id and reaction are required' });
  }

  const token = getTokenForPlatform(platform);
  if (!token) return res.status(500).json({ error: 'Missing access token for platform' });

  const isInstagram = platform === 'instagram';
  const url = isInstagram
    ? `${IG_GRAPH_BASE}/me/messages`
    : `${FB_GRAPH_BASE}/me/messages`;

  try {
    const { data } = await axios.post(
      url,
      {
        recipient: { id: recipient_id },
        sender_action: 'react',
        payload: { message_id, reaction },
      },
      { params: { access_token: token }, headers: { 'Content-Type': 'application/json' } }
    );
    res.json({ success: true, ...data });
  } catch (err) {
    const message = err.response?.data?.error?.message || err.message || 'React failed';
    console.error('React error:', message);
    res.status(err.response?.status || 500).json({ success: false, error: message });
  }
});

module.exports = router;
