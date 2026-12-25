'use strict';
/**
 * WhatsApp Cloud API (Meta). Optional: if the env vars are missing the app
 * falls back to "tap to send" wa.me links, so nothing breaks.
 *
 * Required env: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE
 * Optional env: WHATSAPP_LANG (default "en"), WHATSAPP_BROADCAST_TEMPLATE
 */
const api = () => process.env.WHATSAPP_API_BASE || 'https://graph.facebook.com/v21.0';

const configured = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TEMPLATE);
const broadcastConfigured = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_BROADCAST_TEMPLATE);

async function sendTemplate(to, template, params) {
  const body = {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: template,
      language: { code: process.env.WHATSAPP_LANG || 'en' },
      components: [{ type: 'body', parameters: params.map(p => ({ type: 'text', text: String(p).replace(/\s+/g, ' ').slice(0, 900) })) }]
    }
  };
  const res = await fetch(`${api()}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || 'WhatsApp API error ' + res.status);
  return data.messages && data.messages[0] ? data.messages[0].id : null;   // WhatsApp message id, used to track delivery
}

/** Thank-you template variables: {{1}} name, {{2}} amount, {{3}} type, {{4}} payment mode, {{5}} receipt no, {{6}} receipt link */
const sendThanks = (to, d) => sendTemplate(to, process.env.WHATSAPP_TEMPLATE, [d.name, d.amountText, d.type, d.mode, d.receiptNo, d.link]);
/** Broadcast template variables: {{1}} donor name, {{2}} your message */
const sendBroadcast = (to, name, message) => sendTemplate(to, process.env.WHATSAPP_BROADCAST_TEMPLATE, [name, message]);

module.exports = { configured, broadcastConfigured, sendThanks, sendBroadcast };
