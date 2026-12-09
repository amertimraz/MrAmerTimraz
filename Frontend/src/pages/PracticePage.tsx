import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Check, ChevronLeft, Clock, Share2, Trophy, X, ArrowRight, MessageCircle } from 'lucide-react';
import { practiceApi, type PracticeExamSummary, type PracticeQuestion, type PracticeAnswerResult, type PracticeFinish, type PracticeRow } from '../api/practice';
import { waLink } from '../data/contact';

const BG = 'radial-gradient(circle at 50% -10%, #1e3a5f 0%, #0b1120 55%, #060a14 100%)';
const NICK_KEY = 'practice_nick';

// Splits "text ```js ... ``` text" into prose and code parts.
function Rich({ text, small }: { text: string; small?: boolean }) {
  const parts: { code: boolean; body: string }[] = [];
  const re = /```(\w*)\n([\s\S]*?)\n```/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ code: false, body: text.slice(last, m.index) });
    parts.push({ code: true, body: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ code: false, body: text.slice(last) });
  return (
    <>
      {parts.map((p, i) => p.code ? (
        <pre key={i} dir="ltr" className={`text-left font-mono bg-black/40 border border-white/10 rounded-lg p-2.5 my-1.5 overflow-x-auto whitespace-pre ${small ? 'text-[13px]' : 'text-sm sm:text-base'}`}>{p.body}</pre>
      ) : p.body.trim() ? <p key={i} className="whitespace-pre-wrap">{p.body.trim()}</p> : null)}
    </>
  );
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function PracticePage() {
  const [exams, setExams] = useState<PracticeExamSummary[]>([]);
  const [nick, setNick] = useState(() => localStorage.getItem(NICK_KEY) ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [period, setPeriod] = useState<'week' | 'all'>('week');
  const [board, setBoard] = useState<PracticeRow[]>([]);
  const [boardLoading, setBoardLoading] = useState(true);
  const [finished, setFinished] = useState<number[]>([]);

  const [token, setToken] = useState('');
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [title, setTitle] = useState('');
  const [cur, setCur] = useState(0);
  const [res, setRes] = useState<Record<number, PracticeAnswerResult>>({});
  const [checking, setChecking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const [done, setDone] = useState<PracticeFinish | null>(null);
  const [copied, setCopied] = useState(false);

  const playing = !!token && !done;

  useEffect(() => { practiceApi.exams().then(setExams).catch(() => setError('تعذر تحميل الاختبارات، حدّث الصفحة')); }, []);
  useEffect(() => {
    setBoardLoading(true);
    practiceApi.leaderboard(0, period).then(setBoard).catch(() => setBoard([])).finally(() => setBoardLoading(false));
  }, [period, done]);
  useEffect(() => {
    const n = nick.trim();
    if (n.length < 2) { setFinished([]); return; }
    const t = setTimeout(() => practiceApi.progress(n).then(setFinished).catch(() => setFinished([])), 400);
    return () => clearTimeout(t);
  }, [nick, done]);
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [playing]);

  const start = async (exam: number) => {
    const name = nick.trim();
    if (name.length < 2) { setError('اكتب اسمك المستعار الأول (اسم حركي، مش اسمك الحقيقي)'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setBusy(true); setError('');
    try {
      const r = await practiceApi.start(name, exam);
      localStorage.setItem(NICK_KEY, name);
      setToken(r.token); setQuestions(r.questions); setTitle(r.title); setCur(0); setRes({}); setDone(null);
      startedAt.current = Date.now(); setElapsed(0);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(axios.isAxiosError(e) && typeof e.response?.data === 'string' ? e.response.data
        : axios.isAxiosError(e) && e.response?.status === 429 ? 'محاولات كتير في وقت قصير، استنى شوية' : 'حصل خطأ، حاول تاني');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setBusy(false); }
  };

  const pick = async (idx: number) => {
    if (res[cur] || checking) return;
    setChecking(true);
    try { const r = await practiceApi.answer(token, cur, idx); setRes(p => ({ ...p, [cur]: r })); }
    catch { setError('تعذر إرسال الإجابة، حاول تاني'); }
    finally { setChecking(false); }
  };

  const finish = async () => {
    setBusy(true);
    try { setDone(await practiceApi.finish(token)); window.scrollTo({ top: 0 }); }
    catch { setError('تعذر إنهاء الاختبار، حاول تاني'); }
    finally { setBusy(false); }
  };

  const reset = () => { setToken(''); setQuestions([]); setDone(null); setError(''); };

  const share = async () => {
    if (!done) return;
    const msg = `جبت ${done.score}/${done.total} في اختبار البرمجة على منصة مستر عامر! جرّب انت كمان وشوف هتجيب كام 👇`;
    const url = `${location.origin}/practice`;
    try {
      if (navigator.share) await navigator.share({ title: 'اختبار برمجة', text: msg, url });
      else { await navigator.clipboard.writeText(`${msg}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* user cancelled */ }
  };

  const Footer = (
    <footer className="mt-10 border-t border-white/10 pt-6 pb-8 text-center text-sm text-slate-400 space-y-3">
      <p className="text-slate-200 font-bold">مستر عامر تمراز · مدرس البرمجة والذكاء الاصطناعي</p>
      <div className="flex flex-wrap justify-center gap-3">
        <a href={waLink('أهلاً مستر عامر، شفت اختبارات البرمجة المجانية وعايز أعرف أكتر')} target="_blank" rel="noreferrer"
           className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold"><MessageCircle size={16} /> واتساب</a>
        <a href="/" className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/5 text-slate-200 border border-white/10 font-bold">موقع المنصة</a>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed">اختبارات تدريبية على نمط اختبارات البرمجة، غير تابعة لأي جهة رسمية.<br />لا نطلب ولا نخزّن أي بيانات شخصية، الاسم المستعار فقط.</p>
    </footer>
  );

  // ---------- result ----------
  if (done) {
    const pct = done.total ? done.score / done.total : 0;
    const badge = pct === 1 ? ['🏆', 'ممتاز! إجابة كاملة'] : pct >= 0.8 ? ['🌟', 'مستوى قوي'] : pct >= 0.5 ? ['👍', 'كويس، كمّل تدريب'] : ['📚', 'راجع وجرب تاني'];
    return (
      <div className="min-h-dvh text-white px-4 py-8" dir="rtl" style={{ background: BG }}>
        <div className="max-w-md mx-auto">
          <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-6 text-center">
            <div className="text-5xl mb-2" aria-hidden>{badge[0]}</div>
            <h1 className="text-xl font-extrabold mb-1">{done.nickname}</h1>
            <p className="text-4xl font-black text-amber-300 my-2" dir="ltr">{done.score} / {done.total}</p>
            <p className="font-bold mb-1">{badge[1]}</p>
            <p className="text-slate-400 text-sm">ترتيبك في الاختبار: #{done.rank} · الوقت: {fmt(done.durationSeconds)}</p>
            <div className="grid gap-3 mt-5">
              <button onClick={share} className="min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-600 font-bold flex items-center justify-center gap-2"><Share2 size={18} />{copied ? 'تم نسخ الرابط ✓' : 'شارك نتيجتك مع صحابك'}</button>
              <a href={waLink(`أنا ${done.nickname} وجبت ${done.score}/${done.total} في الاختبار المجاني، عايز أعرف تفاصيل الدروس والمنصة`)} target="_blank" rel="noreferrer"
                 className="min-h-[48px] rounded-xl bg-white/10 border border-white/15 font-bold flex items-center justify-center gap-2"><MessageCircle size={18} />كلّم مستر عامر على واتساب</a>
              <button onClick={reset} className="min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 font-bold">جرّب اختبار تاني</button>
            </div>
          </div>
          <Board rows={board} loading={boardLoading} period={period} setPeriod={setPeriod} me={done.nickname} />
          {Footer}
        </div>
      </div>
    );
  }

  // ---------- quiz ----------
  if (playing) {
    const q = questions[cur], r = res[cur];
    const last = cur === questions.length - 1;
    const answered = Object.keys(res).length;
    return (
      <div className="min-h-dvh text-white flex flex-col" dir="rtl" style={{ background: BG }}>
        <header className="bg-[#0d9488]/90 flex items-center justify-between gap-2 px-3 py-3 sticky top-0 z-10">
          <span className="font-bold text-sm truncate">{title}</span>
          <span className="flex items-center gap-2 text-xs shrink-0">
            <span className="flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-full" dir="ltr"><Clock size={13} />{fmt(elapsed)}</span>
            <span className="bg-white/10 px-2.5 py-1 rounded-full" dir="ltr">{cur + 1} / {questions.length}</span>
          </span>
        </header>
        <div className="h-1.5 bg-black/30"><div className="h-full bg-amber-400 transition-all" style={{ width: `${((cur + 1) / questions.length) * 100}%` }} /></div>
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5">
          <div className="font-extrabold text-lg leading-relaxed mb-4"><Rich text={q.text} /></div>
          <div className="flex flex-col gap-2.5">
            {q.options.map((o, i) => {
              let cls = 'border-white/10 bg-white/[0.04] active:bg-white/[0.09]';
              if (r) cls = i === r.correct ? 'border-emerald-500 bg-emerald-500/10' : i === r.chosen ? 'border-rose-500 bg-rose-500/10' : 'border-white/5 bg-white/[0.02] opacity-60';
              return (
                <div key={i}>
                  <button onClick={() => pick(i)} disabled={!!r || checking}
                    className={`w-full text-right flex items-start gap-3 py-3 px-3.5 rounded-xl border-2 transition ${cls}`}>
                    <span className="mt-0.5 w-6 h-6 rounded-full bg-white/10 text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                    <span className="min-w-0 flex-1 font-bold"><Rich text={o} small /></span>
                    {r && i === r.correct && <Check size={20} className="text-emerald-400 shrink-0" />}
                    {r && i === r.chosen && i !== r.correct && <X size={20} className="text-rose-400 shrink-0" />}
                  </button>
                  {r && r.explanations[i] && <p className="text-[13px] leading-relaxed text-slate-300 mt-1.5 mb-1 px-2">{r.explanations[i]}</p>}
                </div>
              );
            })}
          </div>
          {r && <p className={`text-center font-bold mt-4 ${r.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>{r.isCorrect ? 'إجابة صحيحة! 🎉' : 'إجابة غير صحيحة'}</p>}
          {error && <p className="text-center text-rose-400 text-sm mt-3">{error}</p>}
          <div className="sticky bottom-0 -mx-4 px-4 py-3 mt-6 bg-gradient-to-t from-[#060a14] via-[#060a14]/95 to-transparent">
            {last ? (
              <button onClick={finish} disabled={busy || !r} className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 font-bold">{busy ? 'جاري الحساب...' : 'إنهاء وعرض النتيجة'}</button>
            ) : (
              <button onClick={() => { setError(''); setCur(c => c + 1); window.scrollTo({ top: 0 }); }} disabled={!r} className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 disabled:opacity-40 font-bold flex items-center justify-center gap-1">السؤال التالي <ChevronLeft size={18} /></button>
            )}
            <p className="text-center text-xs text-slate-500 mt-2">أجبت على {answered} من {questions.length}</p>
          </div>
        </main>
      </div>
    );
  }

  // ---------- home ----------
  return (
    <div className="min-h-dvh text-white px-4 py-8" dir="rtl" style={{ background: BG }}>
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-6">
          <p className="text-amber-300 font-bold text-sm mb-1">مجاني ١٠٠٪ · من غير تسجيل</p>
          <h1 className="text-2xl sm:text-3xl font-black leading-snug mb-2">اختبر نفسك في البرمجة<br />وادخل لوحة الأوائل 🏆</h1>
          <p className="text-slate-400 text-sm">٥ اختبارات، كل اختبار ٢٠ سؤال، وشرح لكل اختيار بعد ما تجاوب.</p>
        </div>

        <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 mb-5">
          <label htmlFor="nick" className="block font-bold mb-1">اسمك المستعار</label>
          <p className="text-xs text-slate-400 mb-2">اسم حركي بيظهر في لوحة الأوائل. لا تكتب اسمك الحقيقي ولا رقم تليفونك.</p>
          <input id="nick" value={nick} onChange={e => { setNick(e.target.value); setError(''); }} maxLength={20} autoComplete="off"
            placeholder="مثال: بطل الجافا" className="w-full min-h-[48px] bg-black/30 border border-white/15 rounded-xl px-4 text-center text-base focus:outline-none focus:border-amber-400" />
          {error && <p role="alert" className="text-rose-400 text-sm mt-2">{error}</p>}
        </div>

        <div className="grid gap-3 mb-2">
          {exams.map((e, idx) => {
            const locked = idx > 0 && !finished.includes(exams[idx - 1].number);
            const isDone = finished.includes(e.number);
            return (
            <button key={e.number} onClick={() => start(e.number)} disabled={busy || locked} aria-disabled={locked}
              className={`min-h-[64px] flex items-center justify-between gap-3 text-right bg-white/[0.05] hover:bg-white/[0.09] active:scale-[0.99] border border-white/10 rounded-2xl px-4 py-3 transition disabled:opacity-50 ${locked ? 'grayscale' : ''}`}>
              <span><span className="block font-extrabold">{e.title}</span><span className="text-xs text-slate-400">{locked ? `🔒 حُل ${exams[idx - 1].title} الأول` : `${e.questionCount} سؤال · بدون وقت محدد`}</span></span>
              {!locked && <span className="flex items-center gap-1 text-amber-300 font-bold text-sm shrink-0">{isDone ? 'حلّه تاني' : 'ابدأ'} <ArrowRight size={16} className="rotate-180" /></span>}
            </button>
            );
          })}
        </div>

        <Board rows={board} loading={boardLoading} period={period} setPeriod={setPeriod} />
        {Footer}
      </div>
    </div>
  );
}

function Board({ rows, loading, period, setPeriod, me }: { rows: PracticeRow[]; loading: boolean; period: 'week' | 'all'; setPeriod: (p: 'week' | 'all') => void; me?: string }) {
  return (
    <section className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 mt-6" aria-label="لوحة الأوائل">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold flex items-center gap-2"><Trophy size={18} className="text-amber-400" /> لوحة الأوائل</h2>
        <div className="flex bg-black/30 rounded-lg p-0.5 text-xs font-bold">
          {(['week', 'all'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`min-h-[36px] px-3 rounded-md ${period === p ? 'bg-amber-400 text-slate-900' : 'text-slate-300'}`}>{p === 'week' ? 'الأسبوع' : 'الكل'}</button>
          ))}
        </div>
      </div>
      {loading ? <p className="text-center text-slate-500 text-sm py-4">جاري التحميل...</p>
        : rows.length === 0 ? <p className="text-center text-slate-400 text-sm py-4">لسه مفيش نتايج، كن أول واحد! 💪</p>
        : <ol className="space-y-1.5">
            {rows.map((r, i) => (
              <li key={i} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm ${me && r.nickname === me ? 'bg-amber-400/15 border border-amber-400/50' : 'bg-black/20'}`}>
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-6 text-center shrink-0 text-slate-400">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
                  <bdi className="font-bold truncate">{r.nickname}</bdi>
                </span>
                <span className="text-slate-300 shrink-0 text-xs" dir="ltr">{r.score}/{r.total} · {fmt(r.durationSeconds)}</span>
              </li>
            ))}
          </ol>}
    </section>
  );
}
