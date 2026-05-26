function normalizeToken(token) {
  return typeof token === 'string' ? token.trim().replace(/^["']|["']$/g, '') : '';
}

function getTokenForPlatform(platform) {
  if (platform === 'instagram') {
    const igToken = normalizeToken(process.env.INSTAGRAM_ACCESS_TOKEN);
    if (igToken) return igToken;
  }
  return normalizeToken(process.env.FB_PAGE_ACCESS_TOKEN);
}

module.exports = { getTokenForPlatform, normalizeToken };
