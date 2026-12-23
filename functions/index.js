/** AI request handler. Configure AI_API_KEY and APPROVED_EMAILS in private
 * runtime storage before deployment. Keep account information out of source control.
 */

const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const admin = require('firebase-admin');

admin.initializeApp();

const AI_API_KEY = defineSecret('AI_API_KEY');
// gemini-flash-latest auto-resolves to the current stable Gemini Flash, so we don't have to
// track version numbers as Google releases new ones. Override via the AI_MODEL param if needed.
const AI_MODEL = defineString('AI_MODEL', { default: 'gemini-flash-latest' });

// instant rule-based note — they just don't reach the paid endpoint.
// Configure privately before deploying. No membership data belongs in a public client.
const APPROVED_EMAILS = defineSecret('APPROVED_EMAILS');
function permittedAccount(email) {
  if (!email || typeof email !== 'string') return false;
  const raw = APPROVED_EMAILS.value() || '';
  const allowed = raw.split(/[,;\n]/).map(s => s.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

// The site allowed to call this endpoint (CORS).
const APP_ORIGIN = 'https://carolinebyrnes25.github.io';

// Output-token ceiling for the note. The note is 2-3 short paragraphs; thinkingBudget:0
// (below) hands the whole budget to the visible answer, so this is comfortable headroom.
const MAX_TOKENS = 1024;

exports.askAI = onRequest(
  { secrets: [AI_API_KEY, APPROVED_EMAILS], region: 'us-central1', maxInstances: 3, cors: [APP_ORIGIN] },
  async (req, res) => {
    try {
      if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }

      // auth: signed-in + allow-listed
      const bearer = (req.get('Authorization') || '').match(/^Bearer (.+)$/);
      if (!bearer) { res.status(401).json({ error: 'Please sign in.' }); return; }
      let decoded;
      try { decoded = await admin.auth().verifyIdToken(bearer[1]); }
      catch (e) { res.status(401).json({ error: 'Session expired — sign in again.' }); return; }
      const email = (decoded.email || '').toLowerCase();
      if (!permittedAccount(email)) { res.status(403).json({ error: 'This account is not on the allow-list.' }); return; }

      const body = req.body || {};
      const system = String(body.system || '').slice(0, 20000);
      let messages = Array.isArray(body.messages) ? body.messages.slice(-4) : [];
      messages = messages
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }));
      if (!messages.length) { res.status(400).json({ error: 'No prompt.' }); return; }

      const key = AI_API_KEY.value();
      if (!key) { res.status(500).json({ error: 'AI_API_KEY secret is not set.' }); return; }

      const text = await callGemini(AI_MODEL.value() || 'gemini-flash-latest', key, system, messages);
      res.json({ text: text });
    } catch (e) {
      res.status(502).json({ error: (e && e.message) || 'Proxy error.' });
    }
  }
);

async function callGemini(model, key, system, messages) {
  // Gemini uses roles "user" / "model" (not "assistant") and a separate system_instruction.
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: contents,
      // thinkingBudget:0 disables Flash's internal reasoning so the full token budget goes to
      // the visible note (a short reply; thinking would otherwise starve it). Ignored by
      // non-thinking models.
      generationConfig: { maxOutputTokens: MAX_TOKENS, thinkingConfig: { thinkingBudget: 0 } },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j && j.error && (j.error.message || j.error)) || 'Gemini ' + r.status);
  const cand = j.candidates && j.candidates[0];
  return ((cand && cand.content && cand.content.parts) || []).map((p) => p.text || '').join('');
}
