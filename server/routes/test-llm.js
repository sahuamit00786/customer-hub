const express = require('express');
const axios = require('axios');
const router = express.Router();

router.post('/', async (req, res) => {
  const { provider, api_key, model_id } = req.body;
  if (!provider || !api_key || !model_id) {
    return res.status(400).json({ error: 'provider, api_key and model_id required' });
  }

  try {
    if (provider === 'openai') {
      const { data } = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        { model: model_id, messages: [{ role: 'user', content: 'Reply with exactly one word: OK' }], max_completion_tokens: 10 },
        { headers: { Authorization: `Bearer ${api_key}` }, timeout: 30000 }
      );
      return res.json({ ok: true, reply: data.choices?.[0]?.message?.content?.trim() });
    }

    if (provider === 'anthropic') {
      const { data } = await axios.post(
        'https://api.anthropic.com/v1/messages',
        { model: model_id, max_tokens: 10, messages: [{ role: 'user', content: 'Reply with exactly one word: OK' }] },
        { headers: { 'x-api-key': api_key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, timeout: 15000 }
      );
      return res.json({ ok: true, reply: data.content?.[0]?.text?.trim() });
    }

    return res.status(400).json({ error: 'Unknown provider' });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.response?.data?.error || err.message;
    return res.status(400).json({ error: msg });
  }
});

module.exports = router;
