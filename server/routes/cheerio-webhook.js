const express = require('express');
const crypto = require('crypto');
const { addWebhookMessage } = require('../store');

const router = express.Router();

function verifySignature(req) {
  const secret = process.env.CHEERIO_WEBHOOK_SECRET;
  if (!secret) return true;

  const signature = req.headers['x-cheerio-signature'] || req.headers['x-hub-signature-256'];
  if (!signature) return false;

  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

router.post('/', (req, res) => {
  try {
    if (!verifySignature(req)) {
      console.warn('[cheerio-webhook] Signature mismatch — rejected');
      return res.sendStatus(403);
    }

    const { event, data } = req.body;
    if (!event || !data) return res.sendStatus(200);

    const io = req.app.get('io');

    if (event === 'message.received') {
      const parsed = {
        platform: 'whatsapp',
        senderId: data.contact_phone || data.contactPhone || data.from,
        recipientId: process.env.CHEERIO_PHONE_NUMBER_ID || 'page',
        conversationId: data.conversation_id || data.conversationId,
        message: data.message || data.text || data.body || '',
        timestamp: data.timestamp
          ? new Date(data.timestamp).toISOString()
          : new Date().toISOString(),
        direction: 'received',
      };
      addWebhookMessage(parsed);
      io?.emit('new_message', parsed);
    }

    if (event === 'message.delivered' || event === 'message.read') {
      io?.emit('message_status', {
        platform: 'whatsapp',
        message_id: data.message_id || data.messageId,
        conversation_id: data.conversation_id || data.conversationId,
        status: event === 'message.delivered' ? 'delivered' : 'read',
      });
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('[cheerio-webhook] Error:', err.message);
    res.sendStatus(200);
  }
});

module.exports = router;
