/**
 * Contact form endpoint (Vercel Function): POST /api/contact.
 *
 * Receives the intake form from the Contact section and emails it to Rafael through Resend
 * (free plan). The destination address and the API key live here on the server / in Vercel
 * environment variables, never in the page or the browser bundle.
 *
 * Environment variables (Vercel project settings):
 *   RESEND_API_KEY   required. Without it the endpoint answers 503 and the form shows its error.
 *   CONTACT_TO       optional. Where messages go (defaults to Rafael's inbox below).
 *   CONTACT_FROM     optional. Sender shown in the inbox. The default (Resend's shared test
 *                    sender) only delivers to the Resend account owner's own address, which
 *                    is exactly this use. A verified domain can replace it later.
 */

declare const process: { env: Record<string, string | undefined> };

const DEFAULT_TO = 'rafaelarturomateo@gmail.com';
const DEFAULT_FROM = 'rafaelmateo.com <onboarding@resend.dev>';
const MAX = { name: 100, email: 254, company: 150, message: 5000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Fields = { name: string; email: string; company: string; message: string; website: string; lang: string };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
/** One line only: keeps header-like characters out of the subject. */
const oneLine = (v: string) => v.replace(/[\r\n\t]+/g, ' ');

/** Same-site requests only (rafaelmateo.com, this deployment's own URL, local dev). */
function sameSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // non-browser clients (curl): the other checks still apply
  let host: string;
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  const own = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean);
  return host === 'rafaelmateo.com' || host === 'www.rafaelmateo.com' || host === 'localhost' || host === '127.0.0.1' || own.includes(host);
}

async function readFields(request: Request): Promise<{ fields: Fields; wantsJson: boolean } | null> {
  const type = request.headers.get('content-type') ?? '';
  try {
    if (type.includes('application/json')) {
      const b = (await request.json()) as Record<string, unknown>;
      return { wantsJson: true, fields: { name: text(b.name, MAX.name), email: text(b.email, MAX.email), company: text(b.company, MAX.company), message: text(b.message, MAX.message), website: text(b.website, 200), lang: text(b.lang, 5) } };
    }
    const f = await request.formData();
    return { wantsJson: false, fields: { name: text(f.get('name'), MAX.name), email: text(f.get('email'), MAX.email), company: text(f.get('company'), MAX.company), message: text(f.get('message'), MAX.message), website: text(f.get('website'), 200), lang: text(f.get('lang'), 5) } };
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!sameSite(request)) return json(403, { ok: false, error: 'forbidden' });
  const parsed = await readFields(request);
  if (!parsed) return json(400, { ok: false, error: 'bad_request' });
  const { fields: f, wantsJson } = parsed;
  const done = () => (wantsJson ? json(200, { ok: true }) : new Response(null, { status: 303, headers: { Location: '/#contact' } }));

  // Spam trap: a filled hidden field means a bot. Pretend it worked and send nothing.
  if (f.website) return done();

  if (!f.name || !f.message || !EMAIL_RE.test(f.email)) return json(400, { ok: false, error: 'invalid' });

  const key = process.env.RESEND_API_KEY;
  if (!key) return json(503, { ok: false, error: 'not_configured' });

  const lines = [
    `Name: ${oneLine(f.name)}`,
    `Email: ${oneLine(f.email)}`,
    `Company or project: ${oneLine(f.company) || '-'}`,
    `Site language: ${f.lang === 'es' ? 'Spanish' : 'English'}`,
    '',
    f.message,
  ];
  let res: Response;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || DEFAULT_FROM,
        to: [process.env.CONTACT_TO || DEFAULT_TO],
        reply_to: f.email,
        subject: `rafaelmateo.com: new message from ${oneLine(f.name)}`.slice(0, 200),
        text: lines.join('\n'),
      }),
    });
  } catch {
    return json(502, { ok: false, error: 'send_failed' });
  }
  if (!res.ok) return json(502, { ok: false, error: 'send_failed' });
  return done();
}
