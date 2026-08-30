import { useState, useEffect, useMemo, useRef } from "react";
import "./styles.css";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

/* ---------------------------------------------------------
   しばこづかい帳 – Shiba Inu household ledger (kakeibo) app
   --------------------------------------------------------- */

const DEFAULT_CATEGORIES = [
  { id: "food", name: "食費", emoji: "🍙", color: "#E2734F", enabled: true, removable: true, reason: "スーパー・コンビニ・外食など、口に入るもの全般。毎日発生する変動費なので、ここを見れば『食にどれだけ使っているか』の体感と実際のズレがすぐ分かります。" },
  { id: "transport", name: "交通費", emoji: "🚃", color: "#4C86A8", enabled: true, removable: true, reason: "電車・バス・タクシー・ガソリン代など移動にかかるお金。定期代のような固定分と、遠出などの臨時分が混ざるので、月ごとの波を見るのに向いています。" },
  { id: "hobby", name: "趣味・娯楽", emoji: "🎮", color: "#9B7DBE", enabled: true, removable: true, reason: "ゲーム・映画・本・推し活など『なくても生きていけるけど大事なもの』。削りすぎるとしんどくなるので、予算を決めて楽しむための枠として使います。" },
  { id: "daily", name: "日用品", emoji: "🧻", color: "#6FA97A", enabled: true, removable: true, reason: "洗剤・ティッシュ・シャンプーなど生活の消耗品。単価は小さいけれど積み重なるので、食費と分けると『生活の基礎コスト』が見えます。" },
  { id: "social", name: "交流費", emoji: "🍻", color: "#D97AA0", enabled: true, removable: true, reason: "飲み会・ランチ会・お出かけなど人と会うためのお金。食費に混ぜると『自分の食事』と『付き合い』の区別がつかなくなるので独立させています。" },
  { id: "gift", name: "プレゼント", emoji: "🎁", color: "#D9A73B", enabled: true, removable: true, reason: "誕生日・お祝い・お土産など人に贈るもの。月によって大きく変動するので、他のジャンルの振り返りを乱さないよう別枠にしています。" },
  { id: "pension", name: "年金", emoji: "🧓", color: "#7F7A6E", enabled: true, removable: true, reason: "国民年金など自分で払う年金の保険料。会社の給与天引きなら不要ですが、自分で納付している人は固定費として記録しておくと年間の見通しが立ちます。" },
  { id: "insurance", name: "健康保険", emoji: "🏥", color: "#4E9B94", enabled: true, removable: true, reason: "国民健康保険など自分で払う保険料。金額が決まっている固定費なので、変動費と分けておくと『毎月必ず出ていくお金』が把握できます。" },
  { id: "other", name: "その他", emoji: "🐾", color: "#A99A86", enabled: true, removable: false, reason: "どのジャンルにも当てはまらないもの用。ここが増えてきたら、新しいジャンルを作るサインです。" },
];

const SUGGESTED_CATEGORIES = [
  { id: "housing", name: "住居費", emoji: "🏠", color: "#B5764F", reason: "家賃・住宅ローンは家計の中で一番大きい固定費になりがち。他の変動費と混ざると『削れる部分』が見えにくくなるので、独立させておくと年間の資産計画が立てやすいです。" },
  { id: "communication", name: "通信費", emoji: "📱", color: "#4472A8", reason: "携帯・ネット代はほぼ毎月固定額。日用品などの変動費と分けておくと、『減らせる支出』と『減らしにくい支出』が一目で区別できます。" },
  { id: "utility", name: "光熱費", emoji: "💡", color: "#D9A23B", reason: "電気・ガス・水道は季節で変動する生活必須費。日用品に含めてしまうと、夏冬の変動が家計の乱れなのか光熱費のせいなのか判断できなくなります。" },
  { id: "medical", name: "医療費・美容", emoji: "💊", color: "#5F9B8B", reason: "『健康保険』は固定の保険料、こちらは通院や薬・美容院など実際にかかった変動費。性質が違うので分けると、急な出費だけを振り返りやすくなります。" },
  { id: "saving", name: "貯金・投資", emoji: "💰", color: "#3F8F6B", reason: "支出ではなく資産形成のためのお金の移動。消費カテゴリと混ぜると『いくら使ったか』が正しく見えなくなるので、別枠にすると月々の貯蓄ペースも追えます。" },
  { id: "education", name: "教育・自己投資", emoji: "📚", color: "#8B6FB0", reason: "書籍や講座費は『趣味・娯楽』に埋もれがち。自己投資として分けておくと、継続の振り返りやモチベーション管理がしやすくなります。" },
];

// ---- mascot dialogue patterns (no AI call needed – picked at random) ----
const IDLE_LINES = [
  "きょう、いくら使った？",
  "おなかすいた…",
  "ごはんまだかな〜",
  "さんぽ行きたいなぁ",
  "ふわぁ、ねむいなぁ",
  "きょうも一日おつかれさま",
  "おひるね日和だなぁ…",
  "なんでも聞いてね〜",
  "のんびりいこ〜",
  "しっぽフリフリ中🐾",
];
const SAVE_LINES = [
  "よし、記録したよ〜",
  "まかせて！ちゃんとメモしたよ",
  "りょうかいです！",
  "はい、書いておいたよ〜",
  "ちゃんと覚えたよ！",
  "きろく、かんりょう！",
  "おつかれさま、記録したよ",
  "がんばったね、メモ完了！",
];
const BIG_AMOUNT_LINES = [
  "おっ、なかなかの金額だね…",
  "たまにはこんな日もあるよね",
  "大きいお買い物だったね〜",
  "うんうん、記録したよ。無理せずね",
  "けっこう使ったねぇ…でも大丈夫！",
];
const WARN_AMOUNT_LINES = [
  "金額、まだ入力されてないよ〜",
  "きんがくを教えてほしいな",
  "0円は記録できないよ？",
];
const WARN_CATEGORY_LINES = [
  "ジャンルのスタンプ、まだ押してないよ",
  "どのジャンルか教えて〜",
  "スタンプ、忘れてない？",
];
const BIG_AMOUNT_THRESHOLD = 8000;

// 既存データに説明（reason）が無い場合は初期値から補う
const BUILTIN_REASONS = Object.fromEntries([...DEFAULT_CATEGORIES, ...SUGGESTED_CATEGORIES].map((c) => [c.id, c.reason]));
function migrateCategories(list) {
  if (!Array.isArray(list)) return DEFAULT_CATEGORIES;
  return list.map((c) => ({ ...c, deleted: !!c.deleted, reason: c.reason || BUILTIN_REASONS[c.id] || "" }));
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const yen = (n) => `¥${Math.round(n || 0).toLocaleString("ja-JP")}`;
const diffYen = (n) => {
  const r = Math.round(n || 0);
  if (r === 0) return "±¥0";
  return `${r > 0 ? "+" : "−"}${yen(Math.abs(r))}`;
};
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function monthKeyOf(y, m) {
  return `${y}-${String(m).padStart(2, "0")}`;
}
function prevMonthOf(y, m) {
  let pm = m - 1, py = y;
  if (pm < 1) { pm = 12; py -= 1; }
  return { y: py, m: pm };
}

/* ---------------- Mascot (chubbier version) ---------------- */
function ShibaMascot({ mood = "idle", size = 92 }) {
  const eyes = {
    idle: (<><ellipse cx="60" cy="90" rx="4.6" ry="5.6" fill="#3A2A22" /><ellipse cx="114" cy="90" rx="4.6" ry="5.6" fill="#3A2A22" /></>),
    happy: (<><path d="M51 88 Q60 77 69 88" stroke="#3A2A22" strokeWidth="4.4" fill="none" strokeLinecap="round" /><path d="M105 88 Q114 77 123 88" stroke="#3A2A22" strokeWidth="4.4" fill="none" strokeLinecap="round" /></>),
    sleepy: (<><path d="M51 91 Q60 96 69 91" stroke="#3A2A22" strokeWidth="4.4" fill="none" strokeLinecap="round" /><path d="M105 91 Q114 96 123 91" stroke="#3A2A22" strokeWidth="4.4" fill="none" strokeLinecap="round" /></>),
  };
  const mouth = {
    idle: <path d="M87 103 Q87 112 79 112 M87 103 Q87 112 95 112" stroke="#3A2A22" strokeWidth="3.6" fill="none" strokeLinecap="round" />,
    happy: (<><path d="M65 103 Q87 124 109 103" stroke="#3A2A22" strokeWidth="4.2" fill="none" strokeLinecap="round" /><ellipse cx="87" cy="110" rx="7.5" ry="5.5" fill="#E48A9A" /></>),
    sleepy: <path d="M79 107 Q87 110 95 107" stroke="#3A2A22" strokeWidth="3.2" fill="none" strokeLinecap="round" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 174 178" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="87" cy="158" rx="64" ry="15" fill="#00000012" />
      <ellipse cx="58" cy="55" rx="15" ry="19" fill="#E3A868" transform="rotate(-20 58 55)" />
      <ellipse cx="116" cy="55" rx="15" ry="19" fill="#E3A868" transform="rotate(20 116 55)" />
      <ellipse cx="60" cy="58" rx="8.5" ry="11" fill="#FBF6EC" transform="rotate(-20 60 58)" />
      <ellipse cx="114" cy="58" rx="8.5" ry="11" fill="#FBF6EC" transform="rotate(20 114 58)" />
      {/* chubby body */}
      <ellipse cx="87" cy="112" rx="76" ry="62" fill="#FBF6EC" />
      <ellipse cx="87" cy="148" rx="52" ry="22" fill="#FEFCF7" opacity="0.9" />
      <ellipse cx="87" cy="118" rx="60" ry="49" fill="#FEFCF7" />
      <ellipse cx="46" cy="108" rx="11.5" ry="8" fill="#F3B6C0" opacity="0.7" />
      <ellipse cx="128" cy="108" rx="11.5" ry="8" fill="#F3B6C0" opacity="0.7" />
      {eyes[mood]}
      <ellipse cx="87" cy="99" rx="7.6" ry="6" fill="#5B4034" />
      {mouth[mood]}
      {/* little paws peeking at the bottom for extra roundness */}
      <ellipse cx="58" cy="168" rx="14" ry="9" fill="#FBF6EC" />
      <ellipse cx="116" cy="168" rx="14" ry="9" fill="#FBF6EC" />
    </svg>
  );
}

function StampButton({ cat, selected, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`stamp-btn${selected ? " stamp-selected" : ""}`} style={{ "--stamp-color": cat.color }} aria-pressed={selected}>
      <span className="stamp-emoji">{cat.emoji}</span>
      <span className="stamp-label">{cat.name}</span>
    </button>
  );
}

export default function ShibaKakeibo({ storage, userEmail, onLogout }) {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [expenses, setExpenses] = useState([]);
  const [financeRecords, setFinanceRecords] = useState({}); // { 'YYYY-MM': {salary, savings, investContribution, investContributionTotal, investPL, investValueTotal} }
  const [tab, setTab] = useState("input");

  // input tab state
  const [date, setDate] = useState(todayStr());
  const [amountDigits, setAmountDigits] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [memo, setMemo] = useState("");
  const [mood, setMood] = useState("idle");
  const [speech, setSpeech] = useState(() => pick(IDLE_LINES));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const moodTimer = useRef(null);
  const idleTimer = useRef(null);

  // category tab state
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("⭐");
  const [newCatColor, setNewCatColor] = useState("#C98A5E");
  const [newCatReason, setNewCatReason] = useState("");
  const [openReasonId, setOpenReasonId] = useState(null); // 説明を開いているジャンル

  // month view state
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1-12
  const [editingCell, setEditingCell] = useState(null); // {day, categoryId}

  // ---- load / persist ----
  useEffect(() => {
    (async () => {
      // 読み込みに失敗したら loaded にしない（初期値で上書き保存してしまうのを防ぐ）
      try {
        const c = await storage.get("categories"); if (c && c.value) setCategories(migrateCategories(JSON.parse(c.value)));
        const e2 = await storage.get("expenses"); if (e2 && e2.value) setExpenses(JSON.parse(e2.value));
        const f = await storage.get("financeRecords"); if (f && f.value) setFinanceRecords(JSON.parse(f.value));
        setLoaded(true);
      } catch (e) {
        console.error(e);
        setLoadError(true);
      }
    })();
  }, []);
  const [saveError, setSaveError] = useState(false);
  const persist = (key, val) => storage.set(key, JSON.stringify(val)).then(() => setSaveError(false)).catch(() => setSaveError(true));
  useEffect(() => { if (loaded) persist("categories", categories); }, [categories, loaded]);
  useEffect(() => { if (loaded) persist("expenses", expenses); }, [expenses, loaded]);
  useEffect(() => { if (loaded) persist("financeRecords", financeRecords); }, [financeRecords, loaded]);

  // ---- idle chatter: swap the idle line every so often while sitting on the input tab ----
  useEffect(() => {
    if (tab !== "input") return;
    idleTimer.current = setInterval(() => {
      setMood((m) => { if (m === "idle") setSpeech(pick(IDLE_LINES)); return m; });
    }, 11000);
    return () => clearInterval(idleTimer.current);
  }, [tab]);

  const visibleCategories = categories.filter((c) => !c.deleted);
  const activeCategories = visibleCategories.filter((c) => c.enabled);

  const showToast = (msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2600); };
  const flashMood = (m, ms = 1600) => {
    setMood(m);
    clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => { setMood("idle"); setSpeech(pick(IDLE_LINES)); }, ms);
  };

  const monthKeyNow = monthKeyOf(now.getFullYear(), now.getMonth() + 1);
  const spentThisMonth = useMemo(() => expenses.filter((e) => e.date.startsWith(monthKeyNow)).reduce((s, e) => s + e.amount, 0), [expenses, monthKeyNow]);

  // ---- record expense (with confirmation step) ----
  const [confirmData, setConfirmData] = useState(null); // {date, amount, categoryId, memo}

  const requestSave = () => {
    const amount = parseInt(amountDigits || "0", 10);
    if (!amount || amount <= 0) { showToast("金額を確認してね"); setSpeech(pick(WARN_AMOUNT_LINES)); flashMood("sleepy", 1500); return; }
    if (!categoryId) { showToast("ジャンルを選んでね"); setSpeech(pick(WARN_CATEGORY_LINES)); flashMood("sleepy", 1500); return; }
    setConfirmData({ date, amount, categoryId, memo: memo.trim() });
  };

  const confirmSave = () => {
    if (!confirmData) return;
    const cat = categories.find((c) => c.id === confirmData.categoryId);
    setExpenses((prev) => [...prev, { id: uid(), ...confirmData }]);
    showToast(`「${cat.name}」に${yen(confirmData.amount)}を記録しました！`);
    setSpeech(confirmData.amount >= BIG_AMOUNT_THRESHOLD ? pick(BIG_AMOUNT_LINES) : pick(SAVE_LINES));
    flashMood("happy", 1900);
    setAmountDigits(""); setMemo(""); setCategoryId(null);
    setConfirmData(null);
  };
  const cancelSave = () => setConfirmData(null);

  const deleteExpense = (id) => setExpenses((prev) => prev.filter((e) => e.id !== id));
  const updateExpense = (id, patch) => setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));


  // ---- categories management ----
  const toggleCategory = (id) => setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)));
  // 削除しても消さずに deleted にする → おすすめ欄から復活できる
  const removeCategory = (id) => { setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, deleted: true } : c))); setOpenReasonId(null); };
  const addSuggested = (sugg) => {
    const existing = categories.find((c) => c.id === sugg.id);
    if (existing) {
      setCategories((prev) => prev.map((c) => (c.id === sugg.id ? { ...c, deleted: false, enabled: true } : c)));
    } else {
      setCategories((prev) => [...prev.slice(0, -1), { id: sugg.id, name: sugg.name, emoji: sugg.emoji, color: sugg.color, reason: sugg.reason || "", enabled: true, removable: true, deleted: false }, prev[prev.length - 1]]);
    }
    showToast(`「${sugg.name}」を追加しました`);
  };
  const addCustomCategory = () => {
    const name = newCatName.trim();
    if (!name) { showToast("ジャンル名を入れてね"); return; }
    const id = "c_" + uid();
    setCategories((prev) => [...prev.slice(0, -1), { id, name, emoji: newCatEmoji || "⭐", color: newCatColor, reason: newCatReason.trim(), enabled: true, removable: true, deleted: false }, prev[prev.length - 1]]);
    setNewCatName(""); setNewCatReason("");
    showToast(`「${name}」を追加しました`);
  };
  const updateCategoryReason = (id, reason) => setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, reason } : c)));

  // おすすめ欄 = 組み込みでまだ無いもの + 削除済みのもの
  const suggestions = useMemo(() => {
    const deleted = categories.filter((c) => c.deleted);
    const builtin = SUGGESTED_CATEGORIES.filter((s) => !categories.some((c) => c.id === s.id));
    return [...deleted, ...builtin];
  }, [categories]);

  // ---- monthly table data ----
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const monthPrefix = monthKeyOf(viewYear, viewMonth);
  const monthExpenses = useMemo(() => expenses.filter((e) => e.date.startsWith(monthPrefix)), [expenses, monthPrefix]);
  const tableCategories = useMemo(() => {
    const usedOtherIds = new Set(monthExpenses.map((e) => e.categoryId));
    const extras = categories.filter((c) => (!c.enabled || c.deleted) && usedOtherIds.has(c.id));
    return [...activeCategories, ...extras];
  }, [activeCategories, categories, monthExpenses]);

  const cellSum = (day, catId) => { const dStr = `${monthPrefix}-${String(day).padStart(2, "0")}`; return monthExpenses.filter((e) => e.date === dStr && e.categoryId === catId).reduce((s, e) => s + e.amount, 0); };
  const dayTotal = (day) => { const dStr = `${monthPrefix}-${String(day).padStart(2, "0")}`; return monthExpenses.filter((e) => e.date === dStr).reduce((s, e) => s + e.amount, 0); };
  const categoryTotal = (catId, list = monthExpenses) => list.filter((e) => e.categoryId === catId).reduce((s, e) => s + e.amount, 0);
  const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

  const isCurrentRealMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;
  const elapsedDays = isCurrentRealMonth ? now.getDate() : daysInMonth;
  const dailyAvg = monthTotal / Math.max(elapsedDays, 1);

  const topCategory = useMemo(() => {
    let best = null;
    for (const c of tableCategories) { const t = categoryTotal(c.id); if (t > 0 && (!best || t > best.total)) best = { cat: c, total: t }; }
    return best;
  }, [tableCategories, monthExpenses]);

  // ---- previous month comparison ----
  const { y: prevY, m: prevM } = prevMonthOf(viewYear, viewMonth);
  const prevMonthPrefix = monthKeyOf(prevY, prevM);
  const prevMonthExpenses = useMemo(() => expenses.filter((e) => e.date.startsWith(prevMonthPrefix)), [expenses, prevMonthPrefix]);
  const prevMonthTotal = prevMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const prevDaysInMonth = new Date(prevY, prevM, 0).getDate();
  const prevDailyAvg = prevMonthTotal / Math.max(prevDaysInMonth, 1);
  const hasPrevData = prevMonthExpenses.length > 0;

  const categoryDiffRanking = useMemo(() => {
    const ids = new Set([...tableCategories.map((c) => c.id), ...prevMonthExpenses.map((e) => e.categoryId)]);
    const rows = [...ids].map((id) => {
      const cat = categories.find((c) => c.id === id) || { id, name: id, emoji: "🐾" };
      const cur = categoryTotal(id, monthExpenses);
      const prev = categoryTotal(id, prevMonthExpenses);
      return { cat, cur, prev, diff: cur - prev };
    }).filter((r) => r.cur !== 0 || r.prev !== 0);
    rows.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    return rows.slice(0, 5);
  }, [tableCategories, monthExpenses, prevMonthExpenses, categories]);

  const changeMonth = (delta) => {
    let m = viewMonth + delta, y = viewYear;
    if (m < 1) { m = 12; y -= 1; } if (m > 12) { m = 1; y += 1; }
    setViewMonth(m); setViewYear(y); setEditingCell(null);
  };

  const editingEntries = editingCell
    ? monthExpenses.filter((e) => e.date === `${monthPrefix}-${String(editingCell.day).padStart(2, "0")}` && (editingCell.categoryId == null || e.categoryId === editingCell.categoryId))
    : [];

  // ---- CSV export ----
  const exportCSV = () => {
    const header = "日付,ジャンル,金額,メモ\n";
    const rows = monthExpenses.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
      const catName = categories.find((c) => c.id === e.categoryId)?.name || "";
      const memoSafe = (e.memo || "").replace(/,/g, "、").replace(/\n/g, " ");
      return `${e.date},${catName},${e.amount},${memoSafe}`;
    }).join("\n");
    const csv = "\uFEFF" + header + rows;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `家計簿_${monthPrefix}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ---- finance (asset) tab helpers ----
  // 現在の貯金総額は「月初めの貯金額 − 支出 ＋ 給与」で自動計算する（手入力するのは月初めの貯金額のみ）
  const emptyFinance = { salary: 0, startSavings: 0, investContribution: 0, investContributionTotal: 0, investPL: 0, investValueTotal: 0 };
  const getFinance = (key) => financeRecords[key] || emptyFinance;
  const updateFinance = (key, patch) => setFinanceRecords((prev) => ({ ...prev, [key]: { ...getFinance(key), ...patch } }));
  const curFinance = getFinance(monthPrefix);
  const expenseTotalOf = (key) => expenses.filter((e) => e.date.startsWith(key)).reduce((s, e) => s + e.amount, 0);
  const computeCurrentSavings = (key) => {
    const r = getFinance(key);
    return (r.startSavings || 0) - expenseTotalOf(key) + (r.salary || 0);
  };
  const curSavings = computeCurrentSavings(monthPrefix);

  const financeSeries = useMemo(() => {
    return Object.keys(financeRecords).sort().map((key) => {
      const r = financeRecords[key];
      const label = `${key.slice(2, 4)}/${key.slice(5, 7)}`;
      return { key, label, savings: computeCurrentSavings(key), investValueTotal: (r.investContributionTotal || 0) + (r.investPL || 0) };
    });
  }, [financeRecords, expenses]);

  return (
    <div className="shiba-kakeibo">
      {!loaded && !loadError && <div className="sk-toast">データを読み込み中…</div>}
      {loadError && <div className="sk-toast" style={{ background: "#B5533C" }}>データを読み込めませんでした。Supabase の設定（テーブル作成・環境変数）を確認して再読み込みしてください。</div>}
      {toast && <div className="sk-toast">{toast}</div>}

      <div className="sk-header">
        <div className="sk-brand"><ShibaMascot mood="idle" size={40} /><span className="sk-title">しばこづかい帳</span></div>
        <div className="sk-month-total">今月の出費<b>{yen(spentThisMonth)}</b></div>
      </div>
      <div className="sk-userbar">
        <span className="sk-user-email" title={userEmail}>👤 {userEmail}</span>
        {saveError && <span className="sk-save-err">保存に失敗しました（通信を確認してね）</span>}
        <button className="sk-mini-btn" onClick={onLogout}>ログアウト</button>
      </div>

      <nav className="sk-nav" aria-label="メニュー">
        {[["input","✏️","記録"],["summary","📖","まとめ"],["assets","💰","資産"],["categories","🏷️","ジャンル"]].map(([id, ico, label]) => (
          <button key={id} className={`sk-nav-btn${tab === id ? " active" : ""}`} onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}>
            <span className="ico" aria-hidden="true">{ico}</span>{label}
          </button>
        ))}
      </nav>

      {tab === "input" && (
        <div className="sk-card">
          <div className="sk-mascot-row">
            <ShibaMascot mood={mood} size={76} />
            <div className="sk-speech">{speech}</div>
          </div>

          <div className="sk-field-label">日付</div>
          <input className="sk-date-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />

          <div className="sk-field-label">金額</div>
          <div className="sk-amount-wrap">
            <span className="sk-yen">¥</span>
            <input className="sk-amount-input" type="text" inputMode="numeric" placeholder="0"
              value={amountDigits ? Number(amountDigits).toLocaleString("ja-JP") : ""}
              onChange={(e) => setAmountDigits(e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""))} />
          </div>

          <div className="sk-field-label">ジャンルのスタンプを押してね</div>
          <div className="stamp-grid">
            {activeCategories.map((c) => (
              <StampButton key={c.id} cat={c} selected={categoryId === c.id} onClick={() => setCategoryId(c.id)} />
            ))}
          </div>

          <div className="sk-field-label">メモ（任意）</div>
          <input className="sk-memo-input" type="text" placeholder="例）コンビニでおやつ" value={memo} onChange={(e) => setMemo(e.target.value)} />

          <button className="sk-save-btn" onClick={requestSave}>スタンプを押す（記録する）</button>

          {confirmData && (() => {
            const cat = categories.find((c) => c.id === confirmData.categoryId);
            return (
              <div className="sk-sheet-bg" onClick={cancelSave}>
                <div className="sk-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                  <div className="sk-sheet-handle" />
                  <div className="sk-sheet-title">この内容で記録しますか？</div>
                  <div className="sk-sheet-rows">
                    <div className="sk-sheet-row"><span className="k">金額</span><span className="v big">{yen(confirmData.amount)}</span></div>
                    <div className="sk-sheet-row"><span className="k">ジャンル</span><span className="v">{cat?.emoji} {cat?.name}</span></div>
                    <div className="sk-sheet-row"><span className="k">日付</span><span className="v">{confirmData.date.replace(/-/g, "/")}</span></div>
                    {confirmData.memo && <div className="sk-sheet-row"><span className="k">メモ</span><span className="v">{confirmData.memo}</span></div>}
                  </div>
                  <div className="sk-sheet-actions">
                    <button className="sk-close-btn" onClick={cancelSave}>修正する</button>
                    <button className="sk-save-btn" onClick={confirmSave}>記録する</button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {tab === "summary" && (
        <div>
          <div className="sk-month-nav">
            <button onClick={() => changeMonth(-1)}>◀</button>
            <span className="sk-month-label">{viewYear}年{viewMonth}月</span>
            <button onClick={() => changeMonth(1)}>▶</button>
          </div>

          <div className="sk-summary-grid">
            <div className="sk-stat"><div className="lbl">支出合計</div><div className="val">{yen(monthTotal)}</div></div>
            <div className="sk-stat"><div className="lbl">1日あたり平均</div><div className="val">{yen(dailyAvg)}</div></div>
            <div className="sk-stat"><div className="lbl">よく使うジャンル</div><div className="val" style={{ fontSize: 14 }}>{topCategory ? `${topCategory.cat.emoji} ${topCategory.cat.name}` : "―"}</div></div>
            <div className="sk-stat"><div className="lbl">記録件数</div><div className="val">{monthExpenses.length}件</div></div>
          </div>

          <div className="sk-card">
            <div className="sk-card-head">
              <div className="sk-section-title">ジャンル別のわりあい・1日平均</div>
              <button className="sk-mini-btn csv" onClick={exportCSV}>⬇ CSVでダウンロード</button>
            </div>
            {tableCategories.filter((c) => categoryTotal(c.id) > 0).sort((a, b) => categoryTotal(b.id) - categoryTotal(a.id)).map((c) => {
              const t = categoryTotal(c.id);
              const pct = monthTotal ? Math.round((t / monthTotal) * 100) : 0;
              const avgDay = t / Math.max(elapsedDays, 1);
              return (
                <div className="sk-bar-row" key={c.id}>
                  <div className="name">{c.emoji} {c.name}</div>
                  <div className="sk-bar-track"><div className="sk-bar-fill" style={{ width: `${pct}%`, background: c.color }} /></div>
                  <div className="amt-col"><span className="amt">{yen(t)}</span><span className="pct">（{pct}%）</span><span className="avgday">平均 {yen(avgDay)}/日</span></div>
                </div>
              );
            })}
            {monthTotal === 0 && <div className="hint">まだこの月の記録がありません。</div>}
          </div>

          <div className="sk-card">
            <div className="sk-section-title">先月との比較</div>
            {!hasPrevData ? (
              <div className="hint">先月（{prevY}年{prevM}月）のデータがまだないので比較できません。</div>
            ) : (
              <>
                <div className="sk-compare-row">
                  <div className="sk-compare-name">総支出</div>
                  <div className="sk-compare-nums">今月 {yen(monthTotal)} ／ 先月 {yen(prevMonthTotal)}</div>
                  <div className={`sk-compare-diff ${monthTotal > prevMonthTotal ? "up" : monthTotal < prevMonthTotal ? "down" : "flat"}`}>{diffYen(monthTotal - prevMonthTotal)}</div>
                </div>
                <div className="sk-compare-row">
                  <div className="sk-compare-name">1日あたり平均</div>
                  <div className="sk-compare-nums">今月 {yen(dailyAvg)} ／ 先月 {yen(prevDailyAvg)}</div>
                  <div className={`sk-compare-diff ${dailyAvg > prevDailyAvg ? "up" : dailyAvg < prevDailyAvg ? "down" : "flat"}`}>{diffYen(dailyAvg - prevDailyAvg)}</div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-soft)", margin: "12px 0 6px" }}>ジャンル別 増減ランキング</div>
                {categoryDiffRanking.length === 0 && <div style={{ fontSize: 12, color: "var(--ink-soft)" }}>比較できるジャンルがありません。</div>}
                {categoryDiffRanking.map((r) => (
                  <div className="sk-compare-row" key={r.cat.id}>
                    <div className="sk-compare-name">{r.cat.emoji} {r.cat.name}</div>
                    <div className="sk-compare-nums">今月 {yen(r.cur)} ／ 先月 {yen(r.prev)}</div>
                    <div className={`sk-compare-diff ${r.diff > 0 ? "up" : r.diff < 0 ? "down" : "flat"}`}>{diffYen(r.diff)}</div>
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="sk-table-wrap">
            <table className="sk-table">
              <thead>
                <tr><th>日付</th>{tableCategories.map((c) => <th key={c.id}>{c.emoji}{c.name}</th>)}<th>合計</th></tr>
              </thead>
              <tbody>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                  const dt = dayTotal(day);
                  return (
                    <tr key={day} className={isCurrentRealMonth && day === now.getDate() ? "today" : undefined}>
                      <td className="clickable" onClick={() => setEditingCell({ day, categoryId: null })}>{day}日</td>
                      {tableCategories.map((c) => {
                        const v = cellSum(day, c.id);
                        return <td key={c.id} className={`clickable${v === 0 ? " zero" : ""}`} onClick={() => setEditingCell({ day, categoryId: c.id })}>{v === 0 ? "―" : yen(v)}</td>;
                      })}
                      <td style={{ fontWeight: 700 }}>{dt === 0 ? "―" : yen(dt)}</td>
                    </tr>
                  );
                })}
                <tr className="total-row"><td>計</td>{tableCategories.map((c) => <td key={c.id}>{yen(categoryTotal(c.id))}</td>)}<td>{yen(monthTotal)}</td></tr>
              </tbody>
            </table>
          </div>

          {editingCell && (
            <div className="sk-edit-panel">
              <div className="sk-edit-head">
                <b style={{ fontSize: 13.5 }}>
                  {viewMonth}月{editingCell.day}日
                  {editingCell.categoryId ? <> ・ {categories.find((c) => c.id === editingCell.categoryId)?.emoji} {categories.find((c) => c.id === editingCell.categoryId)?.name}</> : " ・ この日の記録すべて"}
                </b>
                <button className="sk-close-btn" onClick={() => setEditingCell(null)}>閉じる</button>
              </div>
              {editingEntries.length === 0 && <div className="hint">記録はありません。</div>}
              {editingEntries.map((e) => {
                const cat = categories.find((c) => c.id === e.categoryId);
                return (
                  <div className="sk-edit-row" key={e.id}>
                    <select value={e.categoryId} onChange={(ev) => updateExpense(e.id, { categoryId: ev.target.value })}>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                    </select>
                    <input type="number" value={e.amount} onChange={(ev) => updateExpense(e.id, { amount: parseInt(ev.target.value || "0", 10) })} />
                    <input type="text" placeholder="メモ" value={e.memo || ""} onChange={(ev) => updateExpense(e.id, { memo: ev.target.value })} />
                    <button onClick={() => deleteExpense(e.id)}>削除</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "assets" && (
        <div>
          <div className="sk-month-nav">
            <button onClick={() => changeMonth(-1)}>◀</button>
            <span className="sk-month-label">{viewYear}年{viewMonth}月</span>
            <button onClick={() => changeMonth(1)}>▶</button>
          </div>

          <div className="sk-card">
            <div className="sk-section-title">全財産の管理（手入力）</div>
            <div className="sk-finance-grid">
              <div className="sk-finance-field">
                <label>給与（この月の手取り）</label>
                <input type="number" value={curFinance.salary || ""} placeholder="0" onChange={(e) => updateFinance(monthPrefix, { salary: parseInt(e.target.value || "0", 10) })} />
              </div>
              <div className="sk-finance-field">
                <label>月初めの貯金額</label>
                <input type="number" value={curFinance.startSavings || ""} placeholder="0" onChange={(e) => updateFinance(monthPrefix, { startSavings: parseInt(e.target.value || "0", 10) })} />
              </div>
              <div className="sk-finance-readout"><div className="lbl">今月の支出（自動計算）</div><div className="val">{yen(monthTotal)}</div></div>
              <div className="sk-finance-readout"><div className="lbl">現在の貯金総額（自動計算）</div><div className="val">{yen(curSavings)}</div></div>
            </div>
          </div>

          <div className="sk-card">
            <div className="sk-section-title">積み立て投資（手入力）</div>
            <div className="sk-finance-grid">
              <div className="sk-finance-field"><label>今月の積み立て額</label><input type="number" step="10000" value={curFinance.investContribution || ""} placeholder="0" onChange={(e) => updateFinance(monthPrefix, { investContribution: parseInt(e.target.value || "0", 10) })} /></div>
              <div className="sk-finance-field"><label>積み立て総額</label><input type="number" step="10000" value={curFinance.investContributionTotal || ""} placeholder="0" onChange={(e) => updateFinance(monthPrefix, { investContributionTotal: parseInt(e.target.value || "0", 10) })} /></div>
              <div className="sk-finance-field"><label>評価損益</label><input type="number" value={curFinance.investPL || ""} placeholder="0（マイナス可）" onChange={(e) => updateFinance(monthPrefix, { investPL: parseInt(e.target.value || "0", 10) })} /></div>
              <div className="sk-finance-readout"><div className="lbl">評価額合計（自動計算）</div><div className="val">{yen((curFinance.investContributionTotal || 0) + (curFinance.investPL || 0))}</div></div>
            </div>
          </div>

          <div className="sk-section-title">貯金総額の推移</div>
          <div className="sk-chart-box">
            {financeSeries.length < 2 ? (
              <div className="hint" style={{ padding: 14 }}>2ヶ月分以上のデータが入るとグラフが表示されます。</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={financeSeries} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => yen(v)} />
                  <Line type="monotone" dataKey="savings" name="貯金総額" stroke="#C0503B" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="sk-section-title">積み立て投資 評価額の推移</div>
          <div className="sk-chart-box">
            {financeSeries.length < 2 ? (
              <div className="hint" style={{ padding: 14 }}>2ヶ月分以上のデータが入るとグラフが表示されます。</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={financeSeries} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => yen(v)} />
                  <Line type="monotone" dataKey="investValueTotal" name="評価額合計" stroke="#4C86A8" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div>
          <div className="sk-card">
            <div className="sk-section-title">使うジャンル</div>
            <div className="hint" style={{ marginBottom: 6 }}>アイコンをタップすると、そのジャンルの説明が見られます。</div>
            {visibleCategories.map((c) => (
              <div key={c.id}>
                <div className={`sk-cat-row${openReasonId === c.id ? " open" : ""}`}>
                  <button type="button" className="sk-cat-chip" style={{ background: c.color + "33", color: c.color }} onClick={() => setOpenReasonId(openReasonId === c.id ? null : c.id)} aria-expanded={openReasonId === c.id} aria-label={`${c.name}の説明を${openReasonId === c.id ? "閉じる" : "見る"}`}>{c.emoji}</button>
                  <div className="sk-cat-name">{c.name}</div>
                  <div className="sk-cat-total">{yen(categoryTotal(c.id))}（今月）</div>
                  {c.removable ? (
                    <div className="sk-cat-actions">
                      <button className="sk-mini-btn" onClick={() => toggleCategory(c.id)}>{c.enabled ? "非表示" : "表示"}</button>
                      <button className="sk-mini-btn danger" onClick={() => removeCategory(c.id)}>削除</button>
                    </div>
                  ) : (<span className="sk-cat-fixed">固定</span>)}
                </div>
                {openReasonId === c.id && (
                  <div className="sk-cat-reason">
                    <textarea value={c.reason || ""} placeholder="このジャンルの説明（何を入れるか・分ける理由など）" onChange={(e) => updateCategoryReason(c.id, e.target.value)} rows={5} />
                    <div className="hint">説明はここで直接書き換えられます。</div>
                  </div>
                )}
              </div>
            ))}

            <div className="sk-field-label" style={{ marginTop: 16 }}>新しいジャンルを追加</div>
            <div className="sk-new-cat-form">
              <input className="emoji-in" type="text" value={newCatEmoji} onChange={(e) => setNewCatEmoji(e.target.value)} aria-label="絵文字" />
              <input type="text" placeholder="ジャンル名" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
              <input type="color" value={newCatColor} onChange={(e) => setNewCatColor(e.target.value)} aria-label="色" />
              <textarea className="reason-in" placeholder="説明（任意）例）サブスク・月額サービス。固定費として毎月見直したい" value={newCatReason} onChange={(e) => setNewCatReason(e.target.value)} rows={2} />
              <button className="sk-mini-btn add" onClick={addCustomCategory}>追加する</button>
            </div>
          </div>

          <div className="sk-card">
            <div className="sk-section-title">おすすめのジャンル</div>
            <div className="hint" style={{ marginBottom: 10 }}>あると振り返りやすいジャンルと、削除したジャンルがここに並びます。説明を見て、必要なものだけ追加してください。</div>
            {suggestions.map((s) => (
              <div className="sk-suggest-card" key={s.id}>
                <div className="sk-suggest-top">
                  <div className="sk-cat-chip" style={{ background: s.color + "33", color: s.color }}>{s.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, flex: 1 }}>{s.name}{s.deleted && <span className="sk-badge">削除済み</span>}</div>
                  <button className="sk-mini-btn add" onClick={() => addSuggested(s)}>{s.deleted ? "戻す" : "追加"}</button>
                </div>
                <div className="sk-suggest-reason">{s.reason || "（説明はまだありません）"}</div>
              </div>
            ))}
            {suggestions.length === 0 && (<div className="hint">おすすめのジャンルは全部追加済みです。</div>)}
          </div>
        </div>
      )}
    </div>
  );
}