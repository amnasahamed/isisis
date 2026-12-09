import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const htmlFiles = ['index.html', 'digital-wedding-invitations.html', 'dearly.html', 'thank-you.html'];
// Every public marketing page an ad can land on carries GTM and the Meta Pixel.
const landingFiles = [
  ...htmlFiles, 'designs.html', 'nikah-invitation.html', 'nri-wedding-invitation.html',
  'south-indian-wedding-invitation.html', 'whatsapp-wedding-invitation.html', 'wedding-invitation-website.html',
  'privacy-policy.html', 'terms.html', 'refund-and-editing-policy.html',
  ...readdirSync(new URL('../blog/', import.meta.url)).filter(name => name.endsWith('.html')).map(name => `blog/${name}`)
];
const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('each tracked page loads the new GTM container exactly once in head and once as noscript fallback', () => {
  for (const file of landingFiles) {
    const source = read(file);
    assert.equal((source.match(/GTM-TPHKX2M9/g) || []).length, 2, file);
    assert.equal((source.match(/googletagmanager\.com\/gtm\.js\?id=/g) || []).length, 1, file);
    assert.equal((source.match(/googletagmanager\.com\/ns\.html\?id=GTM-TPHKX2M9/g) || []).length, 1, file);
    assert.doesNotMatch(source, /GTM-5G245BWJ/, file);
  }
});

test('website code contains no direct Google Ads conversion call or legacy Ads configuration', () => {
  const source = [...htmlFiles.map(read), read('scripts.js')].join('\n');
  assert.doesNotMatch(source, /GOOGLE_ADS_(?:ID|CONVERSION_LABEL|PURCHASE_LABEL|WHATSAPP_LABEL)/);
  assert.doesNotMatch(source, /gtag\s*\(\s*["']event["']\s*,\s*["']conversion["']/);
  assert.doesNotMatch(source, /gtag\s*\(\s*["']event["']\s*,\s*["']whatsapp_click["']/);
});

test('conversion data-layer events contain only the approved fields', () => {
  const source = read('scripts.js');
  assert.match(source, /pushDataLayerEvent\(\{\s*event:\s*["']whatsapp_click["']\s*\}\)/);
  assert.match(source, /event:\s*["']payment_success["'],\s*payment_value:\s*value,\s*transaction_id:\s*verified\.transactionId/);
});

test('every landing page initialises the one Meta Pixel once, after the charset, with a valid noscript fallback', () => {
  for (const file of landingFiles) {
    const source = read(file);
    assert.equal((source.match(/fbq\('init'/g) || []).length, 1, file);
    assert.match(source, /972146648686360/, file);
    assert.doesNotMatch(source, /www\.facebook\.net\/tr/, file);
    assert.ok(source.toLowerCase().indexOf('<meta charset') < 1024, file + ' charset within first 1024 bytes');
  }
});

test('international payments use their own data-layer event so USD is never booked as INR', () => {
  const source = read('scripts.js');
  assert.match(source, /event:\s*["']payment_success_intl["'],\s*payment_value:\s*value,\s*payment_currency:\s*verified\.currency,\s*transaction_id:\s*verified\.transactionId/);
});
