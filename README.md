# 🐕 しばこづかい帳 — WEB版セットアップ手順

柴犬の家計簿アプリを **Vercel（公開）＋ Supabase（ログイン・データ保存）** で動かすためのプロジェクトです。
A さん・B さん・C さん…がそれぞれメールアドレスで登録すると、**自分のデータだけ**が見える・編集できる仕組みになっています（データベース側の RLS で強制しているので、他人のデータは取り出せません）。

所要時間の目安：30分ほど。どちらのサービスも無料枠で動きます。

---

## 1. Supabase を用意する（データベース＆ログイン）

1. https://supabase.com にアクセスし、GitHub か メールでサインアップ
2. **New project** → 名前（例 `shiba-kakeibo`）・データベースのパスワード（控えておく）・リージョン **Northeast Asia (Tokyo)** を選んで作成
3. 左メニュー **SQL Editor** → **New query** → このリポジトリの `supabase/schema.sql` の中身を全部貼り付けて **Run**
   - 「Success. No rows returned」と出ればOK
4. 左メニュー **Project Settings（歯車）→ API** で次の2つをコピー
   - `Project URL`（`https://xxxx.supabase.co`）
   - `anon public` キー（長い文字列）
5. （おすすめ）**Authentication → Providers → Email** を開き、
   **Confirm email** を **OFF** にすると、確認メールなしで登録直後から使えます。
   ON のままでも動きますが、登録者はメール内リンクを開く必要があります。

## 2. 動作確認（自分のPCで）

```bash
npm install
cp .env.example .env     # Windows は .env.example をコピーして .env に改名
# .env を開いて、手順1でコピーした URL と anon キーを貼る
npm run dev
```

ブラウザで http://localhost:5173 を開き、新規登録 → 記録 → ログアウト → 別のメールで登録、で
データが分かれていることを確認できます。

## 3. Vercel で公開する

1. このフォルダを GitHub にプッシュ（`.env` は `.gitignore` 済みなので上がりません）
   ```bash
   git init && git add -A && git commit -m "しばこづかい帳 WEB版"
   # GitHub で空のリポジトリを作ってから
   git remote add origin https://github.com/あなたのID/shiba-kakeibo.git
   git push -u origin main
   ```
2. https://vercel.com にサインアップ（GitHub 連携）→ **Add New → Project** → 上のリポジトリを Import
3. Framework は **Vite** が自動検出されます。**Environment Variables** に次の2つを追加
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | 手順1の Project URL |
   | `VITE_SUPABASE_ANON_KEY` | 手順1の anon public キー |
4. **Deploy** → 1〜2分で `https://shiba-kakeibo-xxxx.vercel.app` のようなURLが発行されます
5. Supabase 側に戻り **Authentication → URL Configuration → Site URL** に、そのURLを入れて保存
   （確認メールやパスワードリセットのリンク先になります）

これで A〜E さんにURLを教えれば、それぞれが自分のメールアドレスで登録して使えます。
スマホの「ホーム画面に追加」でアプリのように使えます。

## 3-B. GitHub だけで公開する（GitHub Pages・Vercel 不要）

Vercel を使わず、GitHub Pages で公開する方法です。`.github/workflows/deploy.yml` が同梱されているので、
push するだけで自動ビルド → 公開されます。

1. GitHub で新しいリポジトリを作る（名前は例: `shiba-kakeibo`、Public でも Private でも可 ※Private の Pages は有料プランが必要なので、無料なら **Public** 推奨）
2. このフォルダの中身をすべてアップロード（`node_modules` と `.env` は入れない）
   - ブラウザから: リポジトリの「Add file → Upload files」にフォルダごとドラッグ＆ドロップ
   - `.github` フォルダは隠しフォルダなので、見落とさないように注意
3. リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で2つ登録
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Supabase の Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase の publishable（anon）キー |
4. **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に変更
5. **Actions** タブを開き、「Deploy to GitHub Pages」が緑のチェックになるのを待つ（1〜2分）。
   失敗していたら、手順3のシークレット名を確認して「Re-run jobs」
6. 公開URLは `https://ユーザー名.github.io/リポジトリ名/`（Settings → Pages にも表示されます）
7. Supabase の **Authentication → URL Configuration → Site URL** にそのURLを入れる

以後は、GitHub 上でファイルを編集して commit するだけで自動で再公開されます。

## 4. よくある質問

**Q. 他の人のデータが見えることはない？**
ありません。`kakeibo_data` テーブルに RLS（行レベルセキュリティ）を設定しており、
ログインした本人の `user_id` の行しか SELECT / INSERT / UPDATE / DELETE できません。
anon キーが公開されても、この制約はデータベース側で強制されます。

**Q. 登録できる人を制限したい（A〜E だけにしたい）**
Supabase の **Authentication → Providers → Email** で「Allow new users to sign up」を OFF にし、
**Authentication → Users → Add user** で5人分を手動作成してください。以後、新規登録はできなくなります。

**Q. パスワードを忘れた人がいる**
現状はリセット画面を用意していません。Supabase の **Authentication → Users** から
該当ユーザーの「Send password recovery」または「Reset password」で対応できます（次の改善候補）。

**Q. データはどう保存されている？**
1ユーザー = 1行で、`categories` / `expenses` / `finance_records` を JSON のまま保存しています。
アプリの内部構造は元の家計簿（`window.storage` 版）と同じなので、機能追加は `src/ShibaKakeibo.jsx` を編集するだけです。

## 5. ファイル構成

```
shiba-kakeibo/
├─ index.html
├─ package.json
├─ vite.config.js
├─ .env.example          ← コピーして .env にする
├─ .github/workflows/deploy.yml ← GitHub Pages 用の自動デプロイ設定
├─ supabase/schema.sql   ← Supabase の SQL Editor で実行
└─ src/
   ├─ main.jsx
   ├─ App.jsx            ← ログイン状態の管理・ユーザー切替
   ├─ AuthScreen.jsx     ← ログイン／新規登録画面
   ├─ ShibaKakeibo.jsx   ← 元の家計簿本体（storage をpropで受け取る形に変更）
   └─ lib/
      ├─ supabase.js     ← Supabase クライアント
      └─ userStorage.js  ← ユーザー別の読み書き（自動保存・まとめ書き）
```
