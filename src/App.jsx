import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { createUserStorage } from "./lib/userStorage";
import AuthScreen from "./AuthScreen.jsx";
import ShibaKakeibo from "./ShibaKakeibo.jsx";

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = 確認中

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;
  // ユーザーが変わるたびに、そのユーザー専用のストレージを作り直す
  const storage = useMemo(() => (userId ? createUserStorage(userId) : null), [userId]);

  if (session === undefined) {
    return <div style={{ textAlign: "center", padding: 60, fontFamily: "sans-serif", color: "#8A7F6E" }}>読み込み中…</div>;
  }
  if (!session) return <AuthScreen />;

  return (
    <ShibaKakeibo
      key={userId}
      storage={storage}
      userEmail={session.user.email}
      onLogout={() => supabase.auth.signOut()}
    />
  );
}
