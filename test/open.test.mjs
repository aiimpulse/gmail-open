// node test/open.test.mjs で確かめる（ブラウザも外への通信も使わない）
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../open.js', import.meta.url), 'utf8');
const sandbox = vm.createContext({ URLSearchParams });
vm.runInContext(code, sandbox);
const G = sandbox.GmailOpen;

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

test('16進数のスレッドIDを10進数に直す', () => {
  assert.equal(G.toDecimal('1a2c0829246cce79'), '1885891316759187065');
  assert.equal(G.toDecimal('0'), '0');
  assert.equal(G.toDecimal('00ff'), '255');
  for (const hex of ['ffffffffffffffff', '18c5e2a1b3d4f001', '17537d06ffea3e02', 'abc123', '1']) {
    assert.equal(G.toDecimal(hex), BigInt('0x' + hex).toString(10), hex);
  }
});

test('番号とアカウントを読む', () => {
  const want = { thread: '1885891316759187065', account: 'mizutani@aiimpulse.jp' };
  assert.deepEqual({ ...G.parse('#t=1885891316759187065&a=mizutani%40aiimpulse.jp') }, want);
  assert.deepEqual({ ...G.parse('#t=1885891316759187065&a=mizutani@aiimpulse.jp') }, want);
  assert.deepEqual({ ...G.parse('#h=1a2c0829246cce79&a=mizutani%40aiimpulse.jp') }, want);
  assert.deepEqual({ ...G.parse('#a=eric%2Bops%40example.com&t=12') }, { thread: '12', account: 'eric+ops@example.com' });
});

test('形の合わない値は使わない', () => {
  const empty = { thread: '', account: '' };
  assert.deepEqual({ ...G.parse('') }, empty);
  assert.deepEqual({ ...G.parse('#') }, empty);
  assert.deepEqual({ ...G.parse('#t=abc&a=javascript:alert(1)') }, empty);
  assert.deepEqual({ ...G.parse('#t=1;2&a=a@b') }, empty);
  assert.deepEqual({ ...G.parse('#t=123456789012345678901') }, empty);
  assert.deepEqual({ ...G.parse('#h=1a2c0829246cce79ff') }, empty);
  assert.deepEqual({ ...G.parse('#a=x%40y.com%0d%0aBcc:z@evil.com') }, empty);
  assert.deepEqual({ ...G.parse('#a=x@evil.com/path') }, empty);
});

test('ブラウザのGメールのリンクは今までと同じ形', () => {
  const p = { thread: '1885891316759187065', account: 'mizutani@aiimpulse.jp' };
  assert.equal(G.webUrl(p), 'https://mail.google.com/mail/?authuser=mizutani@aiimpulse.jp#all/thread-f:1885891316759187065');
  assert.equal(G.webUrl({ thread: '12', account: '' }), 'https://mail.google.com/mail/#all/thread-f:12');
  assert.equal(G.webUrl({ thread: '', account: '' }), 'https://mail.google.com/mail/#inbox');
  assert.equal(G.webUrl({ thread: '12', account: 'eric+ops@example.com' }), 'https://mail.google.com/mail/?authuser=eric%2Bops@example.com#all/thread-f:12');
});

test('アプリのリンク', () => {
  const p = { thread: '1885891316759187065', account: 'mizutani@aiimpulse.jp' };
  assert.equal(G.appUrl(p), 'googlegmail://conversation/?conversationID=thread-f:1885891316759187065&account=mizutani@aiimpulse.jp');
  assert.equal(G.appUrl({ thread: '12', account: '' }), 'googlegmail://');
  assert.equal(G.appUrl({ thread: '', account: 'mizutani@aiimpulse.jp' }), 'googlegmail://');
});

test('iPhone・iPad だけをアプリに振り分ける', () => {
  assert.equal(G.isAppleMobile({ userAgent: IPHONE, platform: 'iPhone', maxTouchPoints: 5 }), true);
  assert.equal(G.isAppleMobile({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 5 }), true); // iPad
  assert.equal(G.isAppleMobile({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 0 }), false); // Mac
  assert.equal(G.isAppleMobile({ userAgent: WINDOWS, platform: 'Win32', maxTouchPoints: 0 }), false);
  assert.equal(G.isAppleMobile({ userAgent: ANDROID, platform: 'Linux armv8l', maxTouchPoints: 5 }), false);
});

function fakePage(hash, nav) {
  const links = { web: { href: '' }, app: { href: '' } };
  const moves = [];
  const win = {
    navigator: nav,
    location: {
      hash,
      set href(url) { moves.push(['href', url]); },
      replace(url) { moves.push(['replace', url]); },
    },
  };
  const doc = { documentElement: { className: '' }, getElementById: (id) => links[id] };
  return { win, doc, links, moves };
}

test('iPhone ではアプリを開き、ボタンも用意する', () => {
  const page = fakePage('#t=1885891316759187065&a=mizutani%40aiimpulse.jp', { userAgent: IPHONE, platform: 'iPhone', maxTouchPoints: 5 });
  G.run(page.win, page.doc);
  const app = 'googlegmail://conversation/?conversationID=thread-f:1885891316759187065&account=mizutani@aiimpulse.jp';
  assert.deepEqual(page.moves, [['href', app]]);
  assert.equal(page.doc.documentElement.className, 'apple');
  assert.equal(page.links.app.href, app);
  assert.equal(page.links.web.href, 'https://mail.google.com/mail/?authuser=mizutani@aiimpulse.jp#all/thread-f:1885891316759187065');
});

test('PC ではブラウザのGメールへ移る', () => {
  const page = fakePage('#t=1885891316759187065&a=mizutani%40aiimpulse.jp', { userAgent: WINDOWS, platform: 'Win32', maxTouchPoints: 0 });
  G.run(page.win, page.doc);
  assert.deepEqual(page.moves, [['replace', 'https://mail.google.com/mail/?authuser=mizutani@aiimpulse.jp#all/thread-f:1885891316759187065']]);
  assert.equal(page.doc.documentElement.className, '');
});
