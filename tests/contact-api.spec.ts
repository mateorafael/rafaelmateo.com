import { test, expect } from '@playwright/test';
import { POST } from '../api/contact';

/** The /api/contact function, called directly with Resend mocked out. */
const realFetch = globalThis.fetch;
const env = process.env;
let sent: { url: string; init: RequestInit }[] = [];

test.beforeEach(() => {
  sent = [];
  env.RESEND_API_KEY = 're_test_key';
  delete env.CONTACT_TO;
  delete env.CONTACT_FROM;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    return new Response('{"id":"x"}', { status: 200 });
  }) as typeof fetch;
});
test.afterEach(() => {
  globalThis.fetch = realFetch;
});

const valid = { name: 'Ana', email: 'ana@example.com', company: 'Ana SRL', message: 'Hola', website: '', lang: 'es' };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request('https://rafaelmateo.com/api/contact', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }));

test('sends the email to Rafael through Resend', async () => {
  const res = await post(valid, { origin: 'https://rafaelmateo.com' });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(sent.length).toBe(1);
  expect(sent[0].url).toBe('https://api.resend.com/emails');
  const headers = sent[0].init.headers as Record<string, string>;
  expect(headers.Authorization).toBe('Bearer re_test_key');
  const body = JSON.parse(String(sent[0].init.body));
  expect(body.to).toEqual(['rafaelarturomateo@gmail.com']);
  expect(body.reply_to).toBe('ana@example.com');
  expect(body.subject).toContain('Ana');
  expect(body.text).toContain('Hola');
  expect(body.text).toContain('Ana SRL');
});

test('the honeypot is accepted silently and sends nothing', async () => {
  const res = await post({ ...valid, website: 'http://spam.example' });
  expect(res.status).toBe(200);
  expect(sent.length).toBe(0);
});

test('rejects invalid input', async () => {
  for (const bad of [{ ...valid, name: '' }, { ...valid, email: 'nope' }, { ...valid, message: '  ' }, {}]) {
    expect((await post(bad)).status).toBe(400);
  }
  expect(sent.length).toBe(0);
});

test('rejects other origins and non-JSON junk', async () => {
  expect((await post(valid, { origin: 'https://evil.example' })).status).toBe(403);
  const junk = await POST(new Request('https://rafaelmateo.com/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope' }));
  expect(junk.status).toBe(400);
  expect(sent.length).toBe(0);
});

test('keeps newlines out of the subject', async () => {
  await post({ ...valid, name: 'Ana\r\nBcc: x@y.z' });
  const body = JSON.parse(String(sent[0].init.body));
  expect(/[\r\n]/.test(body.subject)).toBe(false);
});

test('answers 503 until RESEND_API_KEY is set, and 502 when Resend fails', async () => {
  delete env.RESEND_API_KEY;
  expect((await post(valid)).status).toBe(503);
  env.RESEND_API_KEY = 're_test_key';
  globalThis.fetch = (async () => new Response('{}', { status: 422 })) as typeof fetch;
  expect((await post(valid)).status).toBe(502);
});

test('plain HTML form posts get a redirect back to the contact section', async () => {
  const form = new FormData();
  for (const [k, v] of Object.entries(valid)) form.set(k, v);
  const res = await POST(new Request('https://rafaelmateo.com/api/contact', { method: 'POST', body: form }));
  expect(res.status).toBe(303);
  expect(res.headers.get('location')).toBe('/#contact');
  expect(sent.length).toBe(1);
});
