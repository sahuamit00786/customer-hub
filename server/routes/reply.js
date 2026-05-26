const express = require('express');
const axios = require('axios');
const { getTokenForPlatform } = require('../utils/tokens');

const router = express.Router();
const FB_GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';

router.post('/', async (req, res) => {
  const { platform, recipient_id, message, reply_to_id } = req.body;

  if (!recipient_id || !message) {
    return res.status(400).json({ error: 'recipient_id and message are required' });
  }

  const token = getTokenForPlatform(platform);
  if (!token) {
    return res.status(500).json({ error: 'Missing access token for platform' });
  }

  const isInstagram = platform === 'instagram';
  const url = isInstagram
    ? `${IG_GRAPH_BASE}/me/messages`
    : `${FB_GRAPH_BASE}/me/messages`;

  const msgPayload = { text: message };
  if (reply_to_id) msgPayload.reply_to = { message_id: reply_to_id };

  try {
    const { data } = await axios.post(
      url,
      { recipient: { id: recipient_id }, message: msgPayload },
      { params: { access_token: token }, headers: { 'Content-Type': 'application/json' } }
    );
    res.json({ success: true, platform: platform || 'unknown', message_id: data.message_id });
  } catch (err) {
    const message = err.response?.data?.error?.message || err.message || 'Send failed';
    console.error('Reply error:', message);
    res.status(err.response?.status || 500).json({ success: false, error: message });
  }
});

module.exports = router;
