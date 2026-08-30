import { useState } from "react";
import { supabase, isConfigured } from "./lib/supabase";

export default function AuthScreen() {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!email || password.length < 6) { setMsg({ type: "err", text: "メールアドレスと6文字以上のパスワードを入れてね" }); return; }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          setMsg({ type: "ok", text: "登録できました！" });
        } else {
          setMsg({ type: "ok", text: "確認メールを送りました。メール内のリンクを開いてからログインしてください。" });
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      const t = String(err?.message || err);
      const jp = t.includes("Invalid login credentials") ? "メールアドレスかパスワードが違うみたい"
        : t.includes("already registered") ? "このメールアドレスはもう登録されています"
        : t.includes("Email not confirmed") ? "メールの確認がまだです。届いたメールのリンクを開いてね"
        : t.includes("rate limit") ? "少し時間をおいてから試してね"
        : t;
      setMsg({ type: "err", text: jp });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Yomogi&family=Zen+Maru+Gothic:wght@400;700;900&display=swap');
        .auth-wrap { font-family: 'Zen Maru Gothic', sans-serif; color: #3A342C; max-width: 420px; margin: 24px 12px; margin-inline: auto; width: calc(100% - 24px); background: #FAF3E6; border: 1px solid #E4D6BC; border-radius: 20px; padding: 26px 22px; }
        .auth-title { font-family: 'Yomogi', cursive; font-size: 26px; font-weight: 700; text-align: center; margin-bottom: 4px; }
        .auth-sub { text-align: center; font-size: 12.5px; color: #8A7F6E; margin-bottom: 18px; }
        .auth-tabs { display: flex; gap: 5px; background: #F3E8D4; padding: 5px; border-radius: 14px; margin-bottom: 16px; }
        .auth-tab { flex: 1; border: none; background: transparent; padding: 9px; border-radius: 10px; font-family: inherit; font-weight: 700; color: #8A7F6E; cursor: pointer; }
        .auth-tab.active { background: #FBF6EC; color: #C0503B; box-shadow: 0 2px 6px #00000014; }
        .auth-label { font-size: 12.5px; color: #8A7F6E; font-weight: 700; margin: 12px 0 6px; }
        .auth-input { width: 100%; box-sizing: border-box; border: 1.5px solid #E4D6BC; background: #fff; border-radius: 10px; padding: 12px 14px; min-height: 48px; font-size: 16px; font-family: inherit; color: #3A342C; }
        .auth-btn { margin-top: 18px; width: 100%; border: none; border-radius: 14px; background: #C0503B; color: #fff; font-weight: 900; font-size: 16px; padding: 16px; min-height: 56px; cursor: pointer; box-shadow: 0 4px 0 #8f3a2c; font-family: inherit; }
        .auth-btn:disabled { opacity: .6; cursor: default; }
        .auth-msg { margin-top: 12px; font-size: 13px; font-weight: 700; padding: 10px 12px; border-radius: 10px; line-height: 1.5; }
        .auth-msg.err { background: #F8E3DE; color: #8A3B2A; }
        .auth-msg.ok { background: #DCEFE4; color: #2F6B50; }
        .auth-warn { background: #FFF3CD; color: #7A5A00; font-size: 12.5px; padding: 10px 12px; border-radius: 10px; margin-bottom: 14px; line-height: 1.6; }
      `}</style>
      <div className="auth-title">🐕 しばこづかい帳</div>
      <div className="auth-sub">自分専用の家計簿。ログインした人のデータだけが表示されます。</div>

      {!isConfigured && (
        <div className="auth-warn">
          Supabase の設定がまだです。<br />
          <code>.env</code>（Vercel なら環境変数）に <code>VITE_SUPABASE_URL</code> と <code>VITE_SUPABASE_ANON_KEY</code> を設定してください。
        </div>
      )}

      <div className="auth-tabs">
        <button className={`auth-tab${mode === "login" ? " active" : ""}`} onClick={() => { setMode("login"); setMsg(null); }}>ログイン</button>
        <button className={`auth-tab${mode === "signup" ? " active" : ""}`} onClick={() => { setMode("signup"); setMsg(null); }}>新規登録</button>
      </div>

      <form onSubmit={submit}>
        <div className="auth-label">メールアドレス</div>
        <input className="auth-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <div className="auth-label">パスワード（6文字以上）</div>
        <input className="auth-input" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        <button className="auth-btn" type="submit" disabled={busy || !isConfigured}>
          {busy ? "ちょっと待ってね…" : mode === "signup" ? "登録して始める" : "ログイン"}
        </button>
      </form>

      {msg && <div className={`auth-msg ${msg.type}`}>{msg.text}</div>}
    </div>
  );
}
