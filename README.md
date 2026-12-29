# gmail-open

Slack などに貼る「Gメールの1つのやりとり」へのリンクを、iPhone・iPad では Gメールのアプリで、PC ではブラウザの Gメールで開くための中継のページです。

## リンクの形

```
https://aiimpulse.github.io/gmail-open/#t=<スレッドの番号（10進数）>&a=<アカウントのメールアドレス>
```

- `t`：ブラウザの Gメールの URL の `#all/thread-f:` の後ろの数字。Gmail API の threadId（16進数）を使う時は、`t` の代わりに `h=` に入れる。
- `a`：そのメールが入っているアカウント。`@` は `%40` と書いてよい。

## しくみ

- `#` より後ろはサーバーへ送られないため、メールの番号とアカウントは GitHub に届きません。ページは何も保存・送信しません。
- iPhone・iPad では、Gメールのアプリ用のリンク `googlegmail://conversation/?conversationID=thread-f:…&account=…` を開きます。Google の公式の説明は無く、アプリの更新で使えなくなることがあります。その時も、ページの「ブラウザで開く」は使えます。
- ほかの端末では `https://mail.google.com/mail/?authuser=…#all/thread-f:…` へ移ります。
- 形の合わない値は使わず、Gメール以外の場所へは移りません。

## 確かめ方

```
node test/open.test.mjs
```

## やめる時

このリポジトリの GitHub Pages を止めるか、リポジトリを消す。
