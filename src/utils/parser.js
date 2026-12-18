/**
 * Pure, zero-business-logic HTTP/HTTPS URL inspector for QR payloads.
 * Returns normalized URL parts when the scanned QR payload is a valid http(s) URL,
 * or null otherwise.
 */
export function parseQrUrl(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return null;
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }

    const query = {};
    parsed.searchParams.forEach((value, key) => {
      query[key] = value;
    });

    return {
      isUrl: true,
      type: 'url',
      url: parsed.toString(),
      raw: trimmed,
      protocol: parsed.protocol,
      origin: parsed.origin,
      hostname: parsed.hostname,
      port: parsed.port || '',
      pathname: parsed.pathname,
      search: parsed.search,
      query,
      hash: parsed.hash
    };
  } catch (_) {
    return null;
  }
}

export function isHttpUrl(rawText) {
  return Boolean(parseQrUrl(rawText));
}

export function parseScanResult(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return {
      isUrl: false,
      type: 'text',
      url: null,
      text: '',
      raw: ''
    };
  }

  const urlResult = parseQrUrl(rawText);
  if (urlResult) {
    return urlResult;
  }

  const trimmed = rawText.trim();
  return {
    isUrl: false,
    type: 'text',
    url: null,
    text: trimmed,
    raw: trimmed
  };
}
