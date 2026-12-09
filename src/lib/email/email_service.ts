import "server-only";
import { server_env } from "@/lib/env";

/**
 * Transactional email through Brevo (https://developers.brevo.com/reference/sendtransacemail).
 * Without an API key, and ONLY when APP_ENV=development, the message is printed to
 * the server console so the reset/invitation link can be used locally.
 * Recipients' addresses are never logged in production.
 */

export type Email_Message = {
  to: { email: string; name?: string };
  subject: string;
  text: string;
  html: string;
};

const brevo_endpoint = "https://api.brevo.com/v3/smtp/email";

export async function send_email(message: Email_Message): Promise<void> {
  if (!server_env.BREVO_API_KEY || !server_env.EMAIL_FROM_ADDRESS) {
    if (server_env.APP_ENV !== "development") throw new Error("Email provider is not configured");
    console.info(`\n[email:dev] subject="${message.subject}"\n${message.text}\n`);
    return;
  }

  const response = await fetch(brevo_endpoint, {
    method: "POST",
    headers: { "api-key": server_env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: server_env.EMAIL_FROM_ADDRESS, name: server_env.EMAIL_FROM_NAME },
      to: [message.to],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // Status only: the response body may echo the recipient.
    throw new Error(`Email provider responded with status ${response.status}`);
  }
}

function escape_html(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Simple, accessible email with one action link. */
export function build_action_email(input: { title: string; intro: string; action_label: string; url: string; footer: string }) {
  const text = `${input.title}\n\n${input.intro}\n\n${input.action_label}: ${input.url}\n\n${input.footer}`;
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;color:#111;max-width:560px;margin:auto;padding:24px">
<h1 style="font-size:20px">${escape_html(input.title)}</h1>
<p>${escape_html(input.intro)}</p>
<p><a href="${escape_html(input.url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">${escape_html(input.action_label)}</a></p>
<p style="color:#555;font-size:13px">${escape_html(input.footer)}</p></body></html>`;
  return { text, html };
}
