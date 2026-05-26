/**
 * Short hints for Graph errors when listing conversations (helps Meta dashboard setup).
 */
function hintForConversationError(platform, message) {
  if (!message || typeof message !== 'string') return undefined;

  if (
    platform === 'instagram' &&
    message.includes('pages_read_engagement')
  ) {
    return (
      'Meta requires pages_read_engagement on your Page token for Instagram conversations. ' +
      'In Developers → App → Permissions / App Review: add pages_read_engagement. ' +
      'Reconnect the Page and create a new Page access token with that scope; update INSTAGRAM_ACCESS_TOKEN ' +
      '(or use one combined Page token). Messenger may still work without this.'
    );
  }

  if (
    platform === 'instagram' &&
    message.includes('reduce the amount')
  ) {
    return (
      'Instagram listing already asks only for conversation ids (no timestamps). ' +
      'If this error remains, test in Graph API Explorer: GET /{page-id}/conversations?platform=instagram&fields=id&limit=1 ' +
      'with your Page token. You may need Advanced Access / App Review for instagram_manage_messages.'
    );
  }

  if (platform === 'instagram' && message.includes('(#100)')) {
    return (
      'Instagram conversations API rejected this token or Page. Confirm IG Business account is ' +
      'linked to the Page, app has instagram_manage_messages + pages_messaging, and token is a Page token.'
    );
  }

  const lower = message.toLowerCase();
  if (
    platform === 'instagram' &&
    (lower.includes('timeout') || lower.includes('unknown error occurred'))
  ) {
    return (
      'Instagram Graph can be slow or flaky. The server retries automatically; try again after a few seconds. ' +
      'You can raise GRAPH_TIMEOUT_MS in server/.env (default 90000 ms). Use a single Page token (EAA) with instagram_manage_messages.'
    );
  }

  return undefined;
}

module.exports = { hintForConversationError };
