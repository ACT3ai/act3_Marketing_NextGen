// site/static/js/wtc_attrib.js: what a visitor's landing hands over to the app (a partner's click id; and, while the
// app's server allows it, the campaign tags, the linking site and the first page). The real file runs against a small
// stand-in for a browser page.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const SCRIPT = readFileSync(new URL('../../site/static/js/wtc_attrib.js', import.meta.url), 'utf8');
const CLID = 't2_testABCDEFGH123456';
const SIGNUP = 'https://app.act3ai.com/signup/';
const X_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Twitter for iPhone/10.71';
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1';
const DAY = 24 * 60 * 60 * 1000;

const storage = (kept = new Map()) => ({
  kept,
  getItem: (k) => (kept.has(k) ? kept.get(k) : null),
  setItem: (k, v) => void kept.set(k, String(v)),
  removeItem: (k) => void kept.delete(k),
});
/** One browser: what it keeps between pages. */
const browser = () => ({cookie: '', local: storage(), session: storage()});

/** The person opens a page of the website. `server`: the answer to "may it be kept?", a status, or null = no answer. */
async function open(url, {from = '', ua = SAFARI, server = {keep: true}, on = browser(), nav = {}, hrefs = [SIGNUP]} = {}) {
  let here = new URL(url);
  const links = hrefs.map((href) => ({
    tagName: 'A',
    href,
    getAttribute() { return this.href; },
    setAttribute(_, v) { this.href = v; },
  }));
  const asked = [];
  const observers = [];
  const location = {
    get href() { return here.href; }, get hostname() { return here.hostname; }, get protocol() { return here.protocol; },
    get pathname() { return here.pathname; }, get search() { return here.search; }, get hash() { return here.hash; },
  };
  const page = {
    URL, URLSearchParams, JSON, Date, Number, String, Array, Object, Promise, setTimeout, encodeURIComponent, decodeURIComponent,
    location,
    history: {state: null, replaceState(_s, _t, to) { here = new URL(to, here); }},
    navigator: {userAgent: ua, ...nav},
    localStorage: on.local,
    sessionStorage: on.session,
    requestAnimationFrame: (fn) => fn(),
    MutationObserver: class { constructor(cb) { observers.push(cb); } observe() {} },
    fetch: async (to) => {
      asked.push(String(to));
      if (server === null) throw new TypeError('Failed to fetch');
      return typeof server === 'number' ? {ok: false, status: server} : {ok: true, status: 200, json: async () => server};
    },
    document: {
      referrer: from, readyState: 'complete', baseURI: here.href, documentElement: {},
      get cookie() { return on.cookie; },
      set cookie(v) { on.cookie = v.split(';')[0]; },
      querySelector: () => null,
      querySelectorAll: () => links,
      addEventListener() {},
    },
  };
  page.window = page;
  vm.runInNewContext(SCRIPT, page);
  await new Promise((done) => setTimeout(done, 5));
  return {
    on, asked,
    address: () => here.href,
    link: (i = 0) => links[i].href,
    /** what the first link hands over to the app */
    sends: () => Object.fromEntries(new URL(links[0].href).searchParams),
    /** a click on another page of the website: no new page load, the links are drawn again */
    async goTo(path) {
      here = new URL(path, here);
      links.forEach((a, i) => { a.href = hrefs[i]; });
      observers.forEach((cb) => cb([{type: 'childList', addedNodes: [1]}]));
      await new Promise((done) => setTimeout(done, 5));
    },
  };
}
const keptSource = (on) => on.local.getItem('act3_signup_source') ?? on.session.getItem('act3_signup_source');

test('a partner link: its click id goes along on every link to the app and leaves the address', async () => {
  const p = await open(`https://act3ai.com/?wtc_clid=${CLID}&wtc_ref=pod_x1&a=1#top`, {server: {keep: false}});
  assert.deepEqual(p.sends(), {wtc_clid: CLID, wtc_ref: 'pod_x1'});
  assert.equal(p.address(), 'https://act3ai.com/?a=1#top');
  const later = await open('https://act3ai.com/docs/pricing/', {on: p.on, server: {keep: false}});
  assert.deepEqual(later.sends(), {wtc_clid: CLID, wtc_ref: 'pod_x1'});
});

test('inside the browser of X or Instagram the click id stays in the address, on every page: "Open in Safari" takes only that', async () => {
  const p = await open(`https://act3ai.com/?wtc_clid=${CLID}`, {ua: X_IPHONE, server: {keep: false}});
  assert.equal(p.address(), `https://act3ai.com/?wtc_clid=${CLID}`);
  assert.deepEqual(p.sends(), {wtc_clid: CLID});
  await p.goTo('/docs/pricing/');
  assert.equal(p.address(), `https://act3ai.com/docs/pricing/?wtc_clid=${CLID}`);

  const safari = await open(p.address(), {server: {keep: false}});
  assert.deepEqual(safari.sends(), {wtc_clid: CLID});
  assert.equal(safari.address(), 'https://act3ai.com/docs/pricing/');
});

test('where the visitor came from goes along: tags, linking site, first page here', async () => {
  const p = await open('https://act3ai.com/docs/pricing/?utm_source=newsletter&utm_campaign=december_launch', {
    from: 'https://www.reddit.com/r/Filmmakers/comments/abc?x=1',
  });
  const source = {
    utm_source: 'newsletter', utm_campaign: 'december_launch', src_site: 'reddit.com', src_page: 'act3ai.com/docs/pricing/',
  };
  assert.deepEqual(p.sends(), source);
  assert.equal(p.address(), 'https://act3ai.com/docs/pricing/?utm_source=newsletter&utm_campaign=december_launch');
  // drawn again by the site, opened from another page of ours, or found by a later campaign: the first landing stays
  await p.goTo('/docs/mcp/');
  assert.deepEqual(p.sends(), source);
  const next = await open('https://act3ai.com/blog/', {on: p.on, from: 'https://act3ai.com/docs/mcp/'});
  assert.deepEqual(next.sends(), source);
  const second = await open('https://act3ai.com/?utm_source=other', {on: p.on, from: 'https://t.co/x'});
  assert.deepEqual(second.sends(), source);
});

test('a first page alone gives way to a landing that says where from; after 30 days it starts again', async () => {
  const p = await open('https://act3ai.com/');
  assert.deepEqual(p.sends(), {src_page: 'act3ai.com/'});
  const found = await open('https://act3ai.com/docs/mcp/', {on: p.on, from: 'https://news.ycombinator.com/item?id=1'});
  assert.deepEqual(found.sends(), {src_site: 'news.ycombinator.com', src_page: 'act3ai.com/docs/mcp/'});
  const old = JSON.parse(keptSource(p.on));
  p.on.local.setItem('act3_signup_source', JSON.stringify({...old, saved_at: Date.now() - 31 * DAY}));
  const again = await open('https://act3ai.com/?utm_source=later', {on: p.on});
  assert.deepEqual(again.sends(), {utm_source: 'later', src_page: 'act3ai.com/'});
});

test('a link that has tags of its own keeps them; other sites and other parameters are left alone', async () => {
  const hrefs = [SIGNUP, `${SIGNUP}?utm_source=own&plan=pro`, 'https://github.com/ACT3ai/act3', 'https://app.act3ai.com/settings/plans/?tab=pricing-details'];
  const p = await open('https://act3ai.com/?utm_source=x', {hrefs});
  assert.equal(p.link(1), hrefs[1]);
  assert.equal(p.link(2), hrefs[2]);
  assert.equal(p.link(3), 'https://app.act3ai.com/settings/plans/?tab=pricing-details&utm_source=x&src_page=act3ai.com%2F');
});

test('no person, no secret, no other part of an address', async () => {
  const p = await open('https://act3ai.com/?utm_source=mara%40example.com&utm_campaign=launch&token=SECRET&gclid=G1', {
    from: 'https://mail.example.org/inbox/42?subject=private',
  });
  assert.deepEqual(p.sends(), {utm_campaign: 'launch', src_site: 'mail.example.org', src_page: 'act3ai.com/'});
  assert.ok(!/SECRET|G1|mara|private|42/.test(JSON.stringify([...p.on.local.kept])));
  const long = await open(`https://act3ai.com/?utm_source=${'x'.repeat(5000)}`);
  assert.equal(long.sends().utm_source.length, 100);
  for (const path of ['/reset/mara@example.com', '/%3Cscript%3E', `/${'a'.repeat(200)}`]) {
    assert.deepEqual((await open(`https://act3ai.com${path}`)).sends(), {src_page: 'act3ai.com/'});
  }
});

test('it lasts for the tab only when the browser asks for privacy', async () => {
  const p = await open('https://act3ai.com/?utm_source=x', {nav: {globalPrivacyControl: true}});
  assert.equal(p.on.local.kept.size, 0);
  assert.ok(keptSource(p.on));
  assert.equal(p.on.cookie, '');
});

test('leaving the browser of an app: the address carries it, and the real browser goes on with it', async () => {
  const p = await open('https://act3ai.com/', {ua: X_IPHONE, from: 'https://t.co/abc'});
  await p.goTo('/docs/mcp/');
  const safari = await open(p.address());
  assert.deepEqual(safari.sends(), {src_site: 't.co', src_page: 'act3ai.com/'});
  assert.equal(safari.address(), 'https://act3ai.com/docs/mcp/');
});

for (const [what, server] of [['off', {keep: false}], ['not known to an older server', 404], ['not answered (a restart)', 502], ['not reachable', null]]) {
  test(`while the switch is ${what}: nothing kept, every link byte for byte as it was`, async () => {
    const p = await open('https://act3ai.com/?utm_source=x', {from: 'https://t.co/abc', server});
    assert.equal(p.link(), SIGNUP);
    assert.equal(p.on.local.kept.size + p.on.session.kept.size, 0);
    assert.equal(p.on.cookie, '');
    assert.equal(p.address(), 'https://act3ai.com/?utm_source=x');
  });
}

test('switched off again: what was kept is removed', async () => {
  const p = await open('https://act3ai.com/?utm_source=x');
  assert.ok(keptSource(p.on));
  const later = await open('https://act3ai.com/blog/', {on: p.on, from: 'https://act3ai.com/', server: {keep: false}});
  assert.equal(keptSource(later.on), null);
  assert.equal(later.link(), SIGNUP);
});

test('it asks our server once per landing, and not at all on the pages in between or on a local host', async () => {
  const p = await open('https://act3ai.com/', {from: 'https://t.co/abc', server: {keep: false}});
  assert.deepEqual(p.asked, ['https://api.act3ai.com/auth/signup-source']);
  const next = await open('https://act3ai.com/blog/', {on: p.on, from: 'https://act3ai.com/', server: {keep: false}});
  assert.deepEqual(next.asked, []);
  assert.deepEqual((await open('http://localhost:3000/?utm_source=x')).asked, []);
});

test('the test track (*.localhost) talks to the local app and its server', async () => {
  const p = await open('http://act3.localhost:3000/?utm_source=x');
  assert.deepEqual(p.asked, ['http://app.act3.localhost:5589/auth/signup-source']);
  assert.equal(new URL(p.link()).origin, 'http://app.act3.localhost:5588');
});
