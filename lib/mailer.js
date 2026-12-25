'use strict';
/**
 * Sends a representative's login password by email (any SMTP provider: Gmail app password, Brevo, SendGrid, Zoho...).
 * Optional: if SMTP_HOST is not set the app shows the one-time password to the admin instead.
 * Env: SMTP_HOST, SMTP_PORT (default 587), SMTP_SECURE (true for port 465), SMTP_USER, SMTP_PASS, SMTP_FROM
 */
let transport = null;

const configured = () => !!(transport || process.env.SMTP_HOST);

function getTransport() {
  if (transport) return transport;
  const nodemailer = require('nodemailer');
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: +(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined
  });
  return transport;
}

/** Sends the login details. Throws if the mail server refuses or cannot be reached. */
async function sendPassword({ to, name, org, loginId, password, url }) {
  const text = [
    `Dear ${name},`,
    '',
    `You have been added as a donation representative for ${org}.`,
    '',
    `Sign-in page: ${url}`,
    `Login ID: ${loginId}`,
    `Password: ${password}`,
    '',
    'You will be asked to choose your own password when you sign in for the first time.',
    'If you did not expect this email, tell your administrator.'
  ].join('\n');
  await getTransport().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: `Your login for ${org}`,
    text
  });
}

module.exports = { configured, sendPassword, _setTransport: t => { transport = t; } };
