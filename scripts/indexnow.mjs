/** Ping IndexNow (Bing/Yandex) with / and /es/ after a production deploy. */
// Ping IndexNow (Bing, Yandex, Seznam, Naver...) after a production deploy:
//   npm run indexnow
// The key file public/<key>.txt must already be live at https://rafaelmateo.com/<key>.txt.
const KEY = 'ec14ddd109a7c4f31cf8dc7ac4cc2de6';
const HOST = 'rafaelmateo.com';
const urlList = [`https://${HOST}/`, `https://${HOST}/es/`];

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: HTTP ${res.status} ${res.statusText}`, (await res.text()).slice(0, 300));
if (!res.ok && res.status !== 202) process.exit(1);
