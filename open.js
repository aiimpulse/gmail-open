/*
 * Gメールの1つのやりとり（スレッド）を開く中継のページ。
 * リンクの「#」より後ろ（サーバーには送られない部分）から、やりとりの番号とアカウントを読み、
 * iPhone・iPad では Gメールのアプリを、ほかの端末ではブラウザの Gメールを開く。
 *
 * リンクの形：https://aiimpulse.github.io/gmail-open/#t=<thread-f の10進数>&a=<アカウントのメールアドレス>
 *   t の代わりに h=<16進数のスレッドID>（Gmail API の threadId）でもよい。
 */
(function (root) {
  'use strict';

  var EMAIL = /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

  // 16進数のスレッドIDを10進数の文字列に直す（BigInt の無い古い端末でも動くように、1桁ずつ計算する）
  function toDecimal(hex) {
    var digits = [0];
    for (var i = 0; i < hex.length; i++) {
      var carry = parseInt(hex.charAt(i), 16);
      for (var j = 0; j < digits.length; j++) {
        var v = digits[j] * 16 + carry;
        digits[j] = v % 10;
        carry = Math.floor(v / 10);
      }
      while (carry > 0) {
        digits.push(carry % 10);
        carry = Math.floor(carry / 10);
      }
    }
    return digits.reverse().join('').replace(/^0+(?=\d)/, '');
  }

  // 「#」より後ろを読む。形の合わない値は使わない（ほかのサイトへ飛ばされないように）
  function parse(hash) {
    var params = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    var t = (params.get('t') || '').trim();
    var h = (params.get('h') || '').trim();
    var a = (params.get('a') || '').trim();
    if (!/^[0-9]{1,20}$/.test(t)) {
      t = /^[0-9A-Fa-f]{1,16}$/.test(h) ? toDecimal(h) : '';
    }
    if (!EMAIL.test(a)) a = '';
    return { thread: t, account: a };
  }

  // アカウントは「@」をそのまま残し、ほかの記号（+ など）だけを置き換える
  function encodeAccount(account) {
    return encodeURIComponent(account).replace(/%40/g, '@');
  }

  function webUrl(p) {
    var url = 'https://mail.google.com/mail/' + (p.account ? '?authuser=' + encodeAccount(p.account) : '');
    return url + (p.thread ? '#all/thread-f:' + p.thread : '#inbox');
  }

  // Gメールの iPhone アプリの非公式のリンク。番号かアカウントが無い時は、アプリを開くだけにする
  function appUrl(p) {
    if (!p.thread || !p.account) return 'googlegmail://';
    return 'googlegmail://conversation/?conversationID=thread-f:' + p.thread + '&account=' + encodeAccount(p.account);
  }

  // iPhone・iPod・iPad（iPad はパソコンの Safari と同じ名乗り方をするため、触れる点の数でも見分ける）
  function isAppleMobile(nav) {
    var ua = String(nav.userAgent || '');
    return /iPhone|iPad|iPod/.test(ua) || (nav.platform === 'MacIntel' && Number(nav.maxTouchPoints) > 1);
  }

  function run(win, doc) {
    var p = parse(win.location.hash);
    var web = webUrl(p);
    var app = appUrl(p);
    doc.getElementById('web').href = web;
    doc.getElementById('app').href = app;
    if (isAppleMobile(win.navigator)) {
      doc.documentElement.className = 'apple';
      win.location.href = app;
    } else {
      win.location.replace(web);
    }
  }

  root.GmailOpen = { parse: parse, webUrl: webUrl, appUrl: appUrl, isAppleMobile: isAppleMobile, run: run, toDecimal: toDecimal };
  if (typeof document !== 'undefined' && document.getElementById('web')) run(window, document);
})(typeof window !== 'undefined' ? window : globalThis);
