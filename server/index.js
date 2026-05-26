require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const webhookRoutes = require('./routes/webhook');
const conversationsRoutes = require('./routes/conversations');
const messagesRoutes = require('./routes/messages');
const replyRoutes = require('./routes/reply');
const reactRoutes = require('./routes/react');
const sendAttachmentRoutes = require('./routes/send-attachment');
const proxyImageRoutes = require('./routes/proxy-image');
const testLlmRoutes = require('./routes/test-llm');
const { triageConversation } = require('./utils/classify');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.set('io', io);

app.use(cors());
app.use(express.json());

app.use('/webhook', webhookRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/reply', replyRoutes);
app.use('/api/react', reactRoutes);
app.use('/api/send-attachment', sendAttachmentRoutes);
app.use('/api/proxy-image', proxyImageRoutes);
app.use('/api/test-llm', testLlmRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Classify a conversation on demand (used by client for backfill of unclassified convs)
app.post('/api/triage', async (req, res) => {
  const { conversationId, platform, message, senderId, force } = req.body;
  if (!conversationId || !platform) {
    return res.status(400).json({ error: 'conversationId and platform required' });
  }
  try {
    await triageConversation({ conversationId, platform, message: message || '', senderId: senderId || conversationId, force });
    res.json({ ok: true });
  } catch (err) {
    const detail = err.response?.data?.error?.message || err.response?.data?.error || err.message;
    res.status(500).json({ error: detail });
  }
});

const connectedSockets = new Set();

io.on('connection', (socket) => {
  connectedSockets.add(socket.id);
  const transport = socket.conn?.transport?.name || '?';
  console.log(
    `[realtime] Inbox UI CONNECTED | socket=${socket.id} | transport=${transport} | active=${connectedSockets.size}`
  );

  socket.on('disconnect', (reason) => {
    connectedSockets.delete(socket.id);
    console.log(
      `[realtime] Inbox UI DISCONNECTED (${reason}) | socket=${socket.id} | active=${connectedSockets.size}`
    );
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
