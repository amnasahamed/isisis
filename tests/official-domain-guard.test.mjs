import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const pages = [
  ...readdirSync(new URL('../', import.meta.url)).filter(name => name.endsWith('.html')),
  ...readdirSync(new URL('../blog/', import.meta.url)).filter(name => name.endsWith('.html')).map(name => `blog/${name}`)
];
const guardOf = html => html.match(/<script>\/\* Official site only[\s\S]*?<\/script>/)?.[0].slice(8, -9);

function visit(hostname, path = '/nikah-invitation', search = '?utm_source=ig', hash = '') {
  let target = null;
  const location = { hostname, pathname: path, search, hash, replace: url => { target = url; } };
  vm.runInNewContext(guardOf(read('index.html')), { location });
  return target;
}

test('every public page runs the same official-domain guard first, right after the charset', () => {
  const guard = guardOf(read('index.html'));
  assert.ok(guard);
  for (const page of pages) {
    const html = read(page);
    assert.equal(guardOf(html), guard, page);
    assert.match(html, /<head[^>]*>\n\s*<meta charset="?utf-8"?\s*\/?>\n<script>\/\* Official site only/i, page);
  }
});

test('the official site, its subdomains, previews and local testing are never redirected', () => {
  for (const host of ['invitestory.in', 'www.invitestory.in', 'marigold-bhavan.invitestory.in', 'localhost', '127.0.0.1',
    '[::1]', '192.168.1.20', '172.20.10.2', '10.0.0.5', '', 'abc123-invitestorywebsite.myteam.workers.dev',
    '00-landing-git-claude-exciting-5a5869-amnaskt05-9950s-projects.vercel.app']) {
    assert.equal(visit(host), null, host);
  }
});

test('copies on any other domain send the visitor to the same page on invitestory.in', () => {
  for (const host of ['invite-story.vercel.app', 'invitation-card-umber-six.vercel.app', 'invcraftmedia.vercel.app',
    'www.invcraftmedia.com', 'invitestory.in.evil.com', 'fakeinvitestory.in', '172.32.0.1', 'invitestorywebsite.workers.dev.evil.com']) {
    assert.equal(visit(host), 'https://invitestory.in/nikah-invitation?utm_source=ig', host);
  }
  assert.equal(visit('invite-story.vercel.app', '/', '', '#pricing'), 'https://invitestory.in/#pricing');
});
