/** In-memory store for webhook messages and unread counts */
const webhookMessages = [];

const unreadCounts = new Map();

function addWebhookMessage(msg) {
  webhookMessages.push(msg);
  const key = `${msg.platform}:${msg.conversationId || msg.senderId}`;
  unreadCounts.set(key, (unreadCounts.get(key) || 0) + 1);
}

function getWebhookMessages() {
  return [...webhookMessages];
}

function getUnreadCount(platform, conversationId) {
  return unreadCounts.get(`${platform}:${conversationId}`) || 0;
}

function clearUnread(platform, conversationId) {
  unreadCounts.delete(`${platform}:${conversationId}`);
}

module.exports = {
  addWebhookMessage,
  getWebhookMessages,
  getUnreadCount,
  clearUnread,
};
