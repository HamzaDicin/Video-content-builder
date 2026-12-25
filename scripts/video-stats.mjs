// Real reach of public YouTube videos and Shorts, one page read per URL.
//   node scripts/video-stats.mjs <url> [<url> ...]
import { main } from './lib/util.mjs';

const idOf = (u) => u.match(/(?:v=|shorts\/|youtu\.be\/)([\w-]{11})/)?.[1];
const pick = (html, re) => html.match(re)?.[1];

main(async () => {
  const urls = process.argv.slice(2);
  if (!urls.length) throw new Error('Give one or more YouTube watch or Shorts URLs');
  const rows = [];
  for (const url of urls) {
    const id = idOf(url);
    if (!id) { rows.push({ url, error: 'not a YouTube video URL' }); continue; }
    try {
      const res = await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { 'accept-language': 'en' }, signal: AbortSignal.timeout(20000) });
      const html = await res.text();
      const views = Number(pick(html, /"viewCount":"(\d+)"/)), published = pick(html, /"publishDate":"([^"]+)"/);
      if (/"status":"LOGIN_REQUIRED"/.test(html)) {
        console.error('YouTube is asking automated readers to sign in. Stopping here; use the numbers already gathered.');
        break;
      }
      if (!views || !published) { rows.push({ url, error: `no public stats on the page (HTTP ${res.status})` }); continue; }
      const days = Math.max(1, Math.round((Date.now() - Date.parse(published)) / 864e5));
      rows.push({
        url: `https://www.youtube.com/watch?v=${id}`,
        title: JSON.parse(`"${pick(html, /"videoDetails":\{"videoId":"[^"]+","title":"((?:[^"\\]|\\.)*)"/) ?? ''}"`),
        channel: pick(html, /"ownerChannelName":"((?:[^"\\]|\\.)*)"/),
        seconds: Number(pick(html, /"lengthSeconds":"(\d+)"/)),
        published: published.slice(0, 10), views, viewsPerDay: Math.round(views / days),
      });
    } catch (e) { rows.push({ url, error: e.message }); }
  }
  console.log(JSON.stringify(rows, null, 2));
});
