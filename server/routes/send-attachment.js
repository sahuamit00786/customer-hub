const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const { getTokenForPlatform } = require('../utils/tokens');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

const FB_GRAPH_BASE = 'https://graph.facebook.com/v19.0';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';

const MIME_TO_TYPE = {
  'image/': 'image',
  'video/': 'video',
  'audio/': 'audio',
};

function detectAttachmentType(mimetype) {
  for (const [prefix, type] of Object.entries(MIME_TO_TYPE)) {
    if (mimetype.startsWith(prefix)) return type;
  }
  return 'file';
}

router.post('/', upload.single('file'), async (req, res) => {
  const { platform, recipient_id } = req.body;

  if (!recipient_id || !req.file) {
    return res.status(400).json({ error: 'recipient_id and file are required' });
  }

  const token = getTokenForPlatform(platform);
  if (!token) return res.status(500).json({ error: 'Missing access token for platform' });

  const isInstagram = platform === 'instagram';
  const base = isInstagram ? IG_GRAPH_BASE : FB_GRAPH_BASE;

  const attType = detectAttachmentType(req.file.mimetype);

  const form = new FormData();
  form.append('recipient', JSON.stringify({ id: recipient_id }));
  form.append(
    'message',
    JSON.stringify({
      attachment: { type: attType, payload: { is_reusable: true } },
    })
  );
  form.append('filedata', req.file.buffer, {
    filename: req.file.originalname || 'upload',
    contentType: req.file.mimetype,
  });

  try {
    const { data } = await axios.post(`${base}/me/messages`, form, {
      params: { access_token: token },
      headers: { ...form.getHeaders() },
      timeout: 60000,
    });
    res.json({ success: true, message_id: data.message_id });
  } catch (err) {
    const message = err.response?.data?.error?.message || err.message || 'Upload failed';
    console.error('Attachment send error:', message);
    res.status(err.response?.status || 500).json({ success: false, error: message });
  }
});

module.exports = router;
