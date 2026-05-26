const express = require('express');
const crypto = require('crypto');
const { addWebhookMessage } = require('../store');
const { triageConversation } = require('../utils/classify');

const router = express.Router();

function verifySignature(req) {
  const signature = req.headers['x-hub-signature-256'];
  if (!process.env.APP_SECRET) return true;
  if (!signature) return false;

  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', process.env.APP_SECRET)
      .update(JSON.stringify(req.body))
      .digest('hex');

  if (signature.length !== expected.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}

function parseMessagingEvent(entry, platform) {
  const messaging = entry.messaging?.[0];
  if (!messaging?.message?.text) return null;

  const senderId = messaging.sender?.id;
  const recipientId = messaging.recipient?.id;
  const pageId = process.env.FB_PAGE_ID;

  return {
    platform,
    senderId,
    recipientId,
    conversationId: senderId,
    message: messaging.message.text,
    timestamp: messaging.timestamp
      ? new Date(messaging.timestamp).toISOString()
      : new Date().toISOString(),
    direction: senderId === pageId ? 'sent' : 'received',
  };
}

router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    console.log('Webhook verified');
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

router.post('/', (req, res) => {
  try {
    if (!verifySignature(req)) {
      return res.sendStatus(403);
    }

    const body = req.body;
    const io = req.app.get('io');

    if (body.object === 'page') {
      for (const entry of body.entry || []) {
        for (const event of entry.messaging || []) {
          const platform =
            event.message?.is_echo || entry.id === process.env.FB_PAGE_ID
              ? 'messenger'
              : 'messenger';

          const parsed = parseMessagingEvent(
            { messaging: [event] },
            'messenger'
          );
          if (parsed) {
            addWebhookMessage(parsed);
            io?.emit('new_message', parsed);
            if (parsed.direction === 'received') {
              triageConversation(parsed).catch((e) => console.error('[triage] webhook error:', e.message));
            }
          }
        }
      }
    }

    if (body.object === 'instagram') {
      for (const entry of body.entry || []) {
        for (const event of entry.messaging || []) {
          const parsed = parseMessagingEvent(
            { messaging: [event] },
            'instagram'
          );
          if (parsed) {
            addWebhookMessage(parsed);
            io?.emit('new_message', parsed);
            if (parsed.direction === 'received') {
              triageConversation(parsed).catch((e) => console.error('[triage] webhook error:', e.message));
            }
          }
        }
      }
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.sendStatus(200);
  }
});

module.exports = router;
