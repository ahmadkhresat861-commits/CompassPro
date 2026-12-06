// Only allow http(s) links from user-supplied data (zoom_link, recording_url, ...).
// Blocks javascript:, data:, vbscript: etc. (CWE-79). Returns undefined if unsafe.
export function safeUrl(raw) {
  const s = String(raw ?? '').replace(/^[:\s]+/, '').trim();
  if (!s) return undefined;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
  } catch {
    return undefined;
  }
}
