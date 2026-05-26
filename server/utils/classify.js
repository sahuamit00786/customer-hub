const axios = require('axios');
const { supabase } = require('./supabase');

// ── Simple in-memory cache (5 min TTL) ────────────────────────────
let llmCache = null;
let llmCacheAt = 0;
let catCache = null;
let catCacheAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

async function getLlmConfig() {
  if (llmCache && Date.now() - llmCacheAt < CACHE_TTL) return llmCache;
  const { data } = await supabase.from('llm_settings').select('*').eq('id', 1).single();
  llmCache = data;
  llmCacheAt = Date.now();
  return data;
}

async function getCategories() {
  if (catCache && Date.now() - catCacheAt < CACHE_TTL) return catCache;
  const { data } = await supabase.from('categories').select('name').order('name');
  catCache = [...new Set((data || []).map((c) => c.name))];
  catCacheAt = Date.now();
  return catCache;
}

// ── Keyword pre-filter — skip LLM for pure social ─────────────────
function isPureSocial(text) {
  const t = (text || '').trim().toLowerCase();
  if (!t) return true;
  if (t.length < 12 && /^[\s\p{Emoji}\p{P}]+$/u.test(t)) return true;
  const acks = ['thanks', 'thank you', 'ok', 'okay', 'great', 'nice', 'love it',
    'awesome', 'perfect', 'noted', 'sure', 'cool', 'got it', 'understood'];
  return acks.some((a) => t === a || t === a + '!' || t === a + '.');
}

// ── Core classify function ────────────────────────────────────────
async function classify(message) {
  if (isPureSocial(message)) {
    return { category: 'General Appreciation', priority: 'Low', show_on_dashboard: false };
  }

  const cfg = await getLlmConfig();
  if (!cfg?.provider || !cfg?.api_key || !cfg?.model_id) {
    console.warn('[classify] No LLM config — defaulting to Other/Medium');
    return { category: 'Other', priority: 'Medium', show_on_dashboard: true };
  }

  const categories = await getCategories();

  const systemPrompt = `You are a triage classifier for a brand's DM inbox. Output JSON only.

TASK: Pick the single best category from this list:
${categories.map((c, i) => `${i + 1}. ${c}`).join('\n')}

RULES:
- Anyone who says they are a creator, influencer, UGC creator, content creator, wants to collab, promote, or collaborate → "Influencer / Creator Collab"
- Anyone pitching a design agency, packaging studio, B2B service, branding service → "Business / Brand Collab"
- Anyone asking about their order, delivery, tracking → "Order Status Query"
- Anyone asking for a refund or return → "Refund / Return Request"
- Anyone complaining about a product → "Product Complaint"
- Journalist, press, media inquiry → "Media / PR Enquiry"
- Paid sponsorship with rate card → "Sponsorship Request"
- Pure appreciation, compliment, thanks → "General Appreciation"
- Anything else → "Other"

PRIORITY: High=complaints/refunds, Medium=queries/collabs/orders, Low=appreciation/promos
SHOW_ON_DASHBOARD: false only for "General Appreciation" or pure one-word greetings like "Hi", "Hello", "Hey"

EXAMPLES:
Message: "I'm a UGC creator and would love to collaborate with your brand"
Output: {"category":"Influencer / Creator Collab","priority":"Medium","show_on_dashboard":true}

Message: "I promote lifestyle products and can promote your brand on my page"
Output: {"category":"Influencer / Creator Collab","priority":"Medium","show_on_dashboard":true}

Message: "I would like to collaborate with you, are you interested?"
Output: {"category":"Influencer / Creator Collab","priority":"Medium","show_on_dashboard":true}

Message: "I run a branding studio and work with D2C food brands on packaging"
Output: {"category":"Business / Brand Collab","priority":"Medium","show_on_dashboard":true}

Message: "Where is my order? It hasn't arrived yet"
Output: {"category":"Order Status Query","priority":"High","show_on_dashboard":true}

Message: "I want a refund for my purchase"
Output: {"category":"Refund / Return Request","priority":"High","show_on_dashboard":true}

Message: "Love your products!"
Output: {"category":"General Appreciation","priority":"Low","show_on_dashboard":false}

Message: "Hii"
Output: {"category":"General Appreciation","priority":"Low","show_on_dashboard":false}

Now classify this message and respond with JSON only:
{"category":"...","priority":"High|Medium|Low","show_on_dashboard":true|false}`;

  console.log(`\n${'─'.repeat(60)}`);
  console.log(`[classify] ── REQUEST ──────────────────────────────────`);
  console.log(`[classify] provider: ${cfg.provider}  model: ${cfg.model_id}`);
  console.log(`[classify] categories (${categories.length}): ${categories.join(' | ')}`);
  console.log(`[classify] message (${message.length} chars):\n${message.slice(0, 500)}${message.length > 500 ? '\n…[truncated]' : ''}`);
  console.log(`[classify] ────────────────────────────────────────────`);

  try {
    let raw = '{}';

    if (cfg.provider === 'openai') {
      const payload = {
        model: cfg.model_id,
        max_completion_tokens: 2000,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
      };
      console.log(`[classify] → OpenAI payload (messages truncated for readability):`);
      console.log(`[classify]   system prompt length: ${systemPrompt.length} chars`);
      const { data } = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        payload,
        { headers: { Authorization: `Bearer ${cfg.api_key}` }, timeout: 30000 }
      );
      raw = data.choices?.[0]?.message?.content || '{}';
      console.log(`[classify] ← OpenAI raw response: ${raw}`);
      console.log(`[classify]   finish_reason: ${data.choices?.[0]?.finish_reason}`);
    } else if (cfg.provider === 'anthropic') {
      const payload = {
        model: cfg.model_id,
        max_tokens: 150,
        system: systemPrompt,
        messages: [{ role: 'user', content: message }],
      };
      console.log(`[classify] → Anthropic payload:`);
      console.log(`[classify]   system prompt length: ${systemPrompt.length} chars`);
      const { data } = await axios.post(
        'https://api.anthropic.com/v1/messages',
        payload,
        {
          headers: {
            'x-api-key': cfg.api_key,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );
      raw = data.content?.[0]?.text || '{}';
      console.log(`[classify] ← Anthropic raw response: ${raw}`);
      console.log(`[classify]   stop_reason: ${data.stop_reason}  input_tokens: ${data.usage?.input_tokens}  output_tokens: ${data.usage?.output_tokens}`);
    }

    const result = JSON.parse(raw);
    console.log(`[classify] parsed:`, JSON.stringify(result));
    console.log(`[classify] category valid? ${categories.includes(result.category)} → "${categories.includes(result.category) ? result.category : 'Other (FALLBACK)'}"`);
    console.log(`${'─'.repeat(60)}\n`);

    return {
      category: categories.includes(result.category) ? result.category : 'Other',
      priority: ['High', 'Medium', 'Low'].includes(result.priority) ? result.priority : 'Medium',
      show_on_dashboard: result.show_on_dashboard !== false,
    };
  } catch (err) {
    const detail = err.response?.data?.error?.message || err.response?.data?.error || err.response?.data || err.message;
    console.error(`[classify] ✗ LLM ERROR: ${detail}`);
    console.log(`${'─'.repeat(60)}\n`);
    return { category: 'Other', priority: 'Medium', show_on_dashboard: true };
  }
}

// ── Triage a conversation (called from webhook, fire-and-forget) ───
async function triageConversation({ conversationId, platform, message, senderId, force = false }) {
  const now = new Date();

  // Try to find existing record — first by sender_id, then by conv id
  const { data: bySender } = await supabase
    .from('conversation_meta')
    .select('id, last_customer_message_at, classified_at')
    .eq('sender_id', senderId)
    .eq('platform', platform)
    .maybeSingle();

  const { data: byId } = !bySender
    ? await supabase
        .from('conversation_meta')
        .select('id, last_customer_message_at, classified_at')
        .eq('id', conversationId)
        .maybeSingle()
    : { data: null };

  const existing = bySender || byId;
  const recordId = existing?.id || conversationId;

  const isNew = !existing;
  const notYetClassified = !existing?.classified_at;
  const lastAt = existing?.last_customer_message_at ? new Date(existing.last_customer_message_at) : null;
  const isReengagement = lastAt && now - lastAt > 24 * 60 * 60 * 1000;

  const patch = {
    id: recordId,
    platform,
    sender_id: senderId,
    last_customer_message_at: now.toISOString(),
    last_message_snippet: (message || '').slice(0, 300) || null,
  };

  console.log(`[triage] convId=${recordId} isNew=${isNew} notYetClassified=${notYetClassified} isReengagement=${isReengagement} message="${(message||'').slice(0,80)}"`);

  if (force || isNew || notYetClassified || isReengagement) {
    const reason = force ? 'forced' : isNew ? 'new' : notYetClassified ? 'unclassified' : 'reengagement';
    console.log(`[triage] ${reason} — calling LLM classify`);
    const result = await classify((message || '').slice(0, 2400));
    console.log(`[triage] LLM result:`, JSON.stringify(result));
    Object.assign(patch, {
      category: result.category,
      priority: result.priority,
      show_on_dashboard: result.show_on_dashboard,
      trigger_message: (message || '').slice(0, 2400) || null,
      classified_at: now.toISOString(),
    });
  }

  console.log(`[triage] upserting patch:`, JSON.stringify(patch));
  const { data: upserted, error } = await supabase
    .from('conversation_meta')
    .upsert(patch, { onConflict: 'id' })
    .select();

  if (error) throw new Error(`Supabase upsert failed: ${error.message}`);
  console.log(`[triage] upsert success, rows:`, JSON.stringify(upserted));
}

module.exports = { triageConversation, classify };
