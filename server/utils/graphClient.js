const axios = require('axios');

const DEFAULT_TIMEOUT_MS = Number(process.env.GRAPH_TIMEOUT_MS) || 90000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(err, options = {}) {
  const msg = (
    err.response?.data?.error?.message ||
    err.message ||
    ''
  ).toLowerCase();

  if (msg.includes('reduce the amount')) return false;
  if (msg.includes('cannot parse access token')) return false;
  if (msg.includes('validation failed')) return false;
  if (msg.includes('permission')) return false;
  if (msg.includes('oauth')) return false;

  if (msg.includes('timeout')) return true;

  const status = err.response?.status;
  // Bare 500 with no useful message — one retry max (caller may try lighter query)
  if (status >= 500 && status < 600 && !msg.includes('unknown error occurred')) {
    return options?.allow500Retry !== false;
  }

  if (msg.includes('unknown error occurred')) return true;

  const code = err.code;
  if (
    code === 'ECONNABORTED' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'ENOTFOUND' ||
    code === 'ECONNREFUSED'
  ) {
    return true;
  }

  const fbCode = err.response?.data?.error?.code;
  if (fbCode === 1 || fbCode === 2) return true;

  return false;
}

/**
 * GET to Graph API with sane timeout + retries for flaky IG endpoints.
 */
async function graphGet(url, params, options = {}) {
  const timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? 3;
  const logRetries = options.logRetries !== false;

  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const { data } = await axios.get(url, {
        params,
        timeout,
        transitional: { clarifyTimeoutError: true },
      });
      return data;
    } catch (err) {
      lastErr = err;
      if (attempt === maxRetries || !isRetryable(err, options)) {
        throw err;
      }
      const backoff = 600 * Math.pow(2, attempt);
      if (logRetries) {
        const detail =
          err.response?.data?.error?.message || err.message || 'error';
        console.warn(
          `[graph] retry ${attempt + 1}/${maxRetries}: ${detail.slice(0, 100)} (+${backoff}ms)`
        );
      }
      await sleep(backoff);
    }
  }
  throw lastErr;
}

module.exports = { graphGet, DEFAULT_TIMEOUT_MS };
