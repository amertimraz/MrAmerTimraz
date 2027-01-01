import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Eye, MessageCircle, X, ZoomIn, ZoomOut } from 'lucide-react';
import { visitsApi } from '../api/assessments';
import { waLink } from '../data/contact';

// Images live in public/teacher-samples/<id>/ : 1..6.webp (1 is the cover) and t1..t6.webp thumbnails.
// Rebuild them with tools/make_teacher_samples.py after a booklet changes. The pages picked there
// must match LABELS below, and INSIDE must match what the booklets really contain.
type Stage = 'prim' | 'prep' | 'sec';
type Lang = 'ar' | 'en';
interface Booklet { id: string; stage: Stage; lang: Lang; grade: string; subject: string; pages: number }

const ICT = 'تكنولوجيا المعلومات والاتصالات';
const CS = 'الكمبيوتر وتكنولوجيا المعلومات والاتصالات';
const AI = 'البرمجة والذكاء الاصطناعي';

const BOOKLETS: Booklet[] = [
  { id: 'prim4-ar', stage: 'prim', lang: 'ar', grade: 'الصف الرابع الابتدائي', subject: ICT, pages: 122 },
  { id: 'prim5-ar', stage: 'prim', lang: 'ar', grade: 'الصف الخامس الابتدائي', subject: ICT, pages: 122 },
  { id: 'prim5-en', stage: 'prim', lang: 'en', grade: 'الصف الخامس الابتدائي', subject: 'ICT', pages: 146 },
  { id: 'prim6-ar', stage: 'prim', lang: 'ar', grade: 'الصف السادس الابتدائي', subject: ICT, pages: 122 },
  { id: 'prim6-en', stage: 'prim', lang: 'en', grade: 'الصف السادس الابتدائي', subject: 'ICT', pages: 146 },
  { id: 'prep1-ar', stage: 'prep', lang: 'ar', grade: 'الصف الأول الإعدادي', subject: CS, pages: 64 },
  { id: 'prep1-en', stage: 'prep', lang: 'en', grade: 'الصف الأول الإعدادي', subject: 'ICT', pages: 68 },
  { id: 'prep2-ar', stage: 'prep', lang: 'ar', grade: 'الصف الثاني الإعدادي', subject: CS, pages: 102 },
  { id: 'prep2-en', stage: 'prep', lang: 'en', grade: 'الصف الثاني الإعدادي', subject: 'Computer & ICT', pages: 120 },
  { id: 'sec1-ar', stage: 'sec', lang: 'ar', grade: 'الصف الأول الثانوي', subject: AI, pages: 120 },
  { id: 'sec1-en', stage: 'sec', lang: 'en', grade: 'الصف الأول الثانوي', subject: 'Programming & AI', pages: 124 },
  { id: 'sec2-ar', stage: 'sec', lang: 'ar', grade: 'الصف الثاني الثانوي', subject: AI, pages: 164 },
  { id: 'sec2-en', stage: 'sec', lang: 'en', grade: 'الصف الثاني الثانوي', subject: 'Programming & AI', pages: 176 },
];

// Teacher-version price in EGP, per booklet. Language-school (en) editions cost more.
const price = (b: Booklet) => {
  const base = b.stage === 'prim' ? 200 : b.stage === 'prep' ? 250 : b.id.startsWith('sec1') ? 400 : 500;
  return b.lang === 'ar' ? base : base + (b.stage === 'sec' ? 100 : 50);
};

const SAMPLES = 6;
const VERSION = 6; // bump when the images are rebuilt, so browsers drop the cached ones
const img = (id: string, n: number) => `/teacher-samples/${id}/${n}.webp?v=${VERSION}`;
const thumb = (id: string, n: number) => `/teacher-samples/${id}/t${n}.webp?v=${VERSION}`;

const PRIM = ['12 درس بشرح مبسط', 'أسئلة بعد كل درس', '16 اختبار على الوحدات والشهور', 'مراجعة ومصطلحات', '10 اختبارات شاملة', 'نماذج الإجابة'];
const SEC1 = ['4 وحدات - 20 درس', 'شرح مبسط بالصور', 'جداول مقارنة وقاموس لكل وحدة', 'أكثر من 1000 سؤال', '25 اختبار وامتحان شامل', 'نماذج الإجابة'];
const SEC2 = ['شرح وتدريبات على كل درس', 'أسئلة الكتاب المدرسي', 'اختبارات على الوحدات', 'اختبارات شاملة', 'نماذج الإجابة'];
const PREP1 = ['7 دروس بشرح مبسط', 'أسئلة الكتاب المدرسي', 'أسئلة على كل درس', 'اختبار عام على كل درس'];
const PREP2 = ['12 درس بشرح مبسط', 'أكثر من 600 سؤال', 'أسئلة الكتاب المدرسي', '14 اختبار عام', 'نماذج الإجابة'];
const INSIDE: Record<string, string[]> = {
  'prim4-ar': PRIM, 'prim5-ar': PRIM, 'prim5-en': PRIM, 'prim6-ar': PRIM, 'prim6-en': PRIM,
  'prep1-ar': PREP1, 'prep1-en': PREP1,
  'prep2-ar': PREP2, 'prep2-en': PREP2,
  'sec1-ar': SEC1, 'sec1-en': SEC1, 'sec2-ar': SEC2, 'sec2-en': SEC2,
};

const DEFAULT_LABELS = ['الغلاف', 'الفهرس', 'صفحة شرح', 'أسئلة', 'اختبار', 'نموذج الإجابة'];
const LABELS: Record<string, string[]> = {
  'prep1-ar': ['الغلاف', 'الفهرس', 'صفحة شرح', 'مشروع عملي', 'أسئلة الكتاب', 'اختبار'],
  'prep1-en': ['الغلاف', 'الفهرس', 'صفحة شرح', 'مشروع عملي', 'أسئلة الكتاب', 'اختبار'],
  'sec1-ar': ['الغلاف', 'الفهرس', 'صفحة شرح', 'أسئلة', 'اختبار', 'شرح البرمجة'],
  'sec1-en': ['الغلاف', 'الفهرس', 'صفحة شرح', 'أسئلة', 'اختبار', 'شرح البرمجة'],
};
const label = (id: string, n: number) => (LABELS[id] ?? DEFAULT_LABELS)[n - 1];

const BG = 'radial-gradient(circle at 50% -10%, #1e3a5f 0%, #0b1120 55%, #060a14 100%)';

const STAGES: { key: Stage; label: string; title: string }[] = [
  { key: 'prim', label: 'ابتدائي', title: 'المرحلة الابتدائية' },
  { key: 'prep', label: 'إعدادي', title: 'المرحلة الإعدادية' },
  { key: 'sec', label: 'ثانوي', title: 'المرحلة الثانوية' },
];
const LANGS: { key: Lang; label: string }[] = [{ key: 'ar', label: 'عربي' }, { key: 'en', label: 'لغات' }];
// "الصف الأول الإعدادي" -> "الأول الإعدادي"
const shortGrade = (grade: string) => grade.replace('الصف ', '');

const jumpTo = (id: string) => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
};

const langLabel = (l: Lang) => (l === 'ar' ? 'عربي' : 'لغات');

const order = (b: Booklet) =>
  window.open(
    waLink(`أهلاً أستاذ عامر، أنا مدرس ومهتم بمذكرة الترم الثاني: ${b.grade} (${langLabel(b.lang)}) - ${b.subject}، نسخة المدرس بسعر ${price(b)} جنيه. ممكن تفاصيل طريقة الطلب؟`),
    '_blank', 'noopener',
  );

function Viewer({ booklet, start, onClose }: { booklet: Booklet; start: number; onClose: () => void }) {
  const [page, setPage] = useState(start);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // Arabic pages are read from the right, so a zoomed one starts at its right edge
  useEffect(() => {
    const box = scroller.current;
    if (zoom && box) box.scrollLeft = booklet.lang === 'ar' ? box.scrollWidth : 0;
  }, [zoom, booklet.lang]);
  const go = (step: number) => { setZoom(false); setPage(p => ((p - 1 + step + SAMPLES) % SAMPLES) + 1); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // right-to-left: the left arrow moves forward
      if (e.key === 'ArrowLeft') go(1);
      if (e.key === 'ArrowRight') go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  // one-finger horizontal swipe turns the page (not while zoomed, where the finger scrolls)
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from || zoom || (window.visualViewport?.scale ?? 1) > 1.05) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? 1 : -1);
  };

  const round = 'shrink-0 rounded-full bg-white/10 hover:bg-white/20 p-2.5';
  return (
    <div role="dialog" aria-modal="true" aria-label={`عينات ${booklet.grade}`} dir="rtl"
         className="fixed inset-0 z-[60] flex flex-col bg-black/95 p-3 text-white">
      <div className="flex items-center justify-between gap-3 text-sm font-bold">
        <span>{booklet.grade} · {langLabel(booklet.lang)} · <span className="text-orange-300">{label(booklet.id, page)}</span></span>
        <div className="flex gap-2">
          <button onClick={() => setZoom(z => !z)} aria-pressed={zoom} aria-label={zoom ? 'تصغير' : 'تكبير'} className={round}>
            {zoom ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
          </button>
          <button onClick={onClose} autoFocus aria-label="إغلاق" className={round}><X size={20} /></button>
        </div>
      </div>
      {/* dir=ltr so a zoomed page can be scrolled to both of its edges */}
      <div ref={scroller} dir="ltr" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
           className={`flex-1 min-h-0 flex py-2 ${zoom ? 'overflow-auto' : 'items-center justify-center'}`}>
        <img key={page} src={img(booklet.id, page)} alt={`${label(booklet.id, page)} - ${booklet.grade}`} draggable={false}
             onClick={() => setZoom(z => !z)} onContextMenu={e => e.preventDefault()}
             className={`rounded-lg select-none ${zoom
               ? 'w-[260%] sm:w-[1100px] max-w-none h-auto self-start m-auto cursor-zoom-out'
               : 'max-h-full max-w-full h-auto w-auto object-contain cursor-zoom-in'}`} />
      </div>
      <div className="flex items-center justify-center gap-4">
        <button onClick={() => go(-1)} aria-label="الصفحة السابقة" className={round}><ChevronRight size={22} /></button>
        <span dir="ltr" className="text-sm font-bold tabular-nums">{page} / {SAMPLES}</span>
        <button onClick={() => go(1)} aria-label="الصفحة التالية" className={round}><ChevronLeft size={22} /></button>
      </div>
      <button onClick={() => order(booklet)}
              className="mx-auto mt-2 flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2.5 font-black">
        <MessageCircle size={20} /> اطلب بـ {price(booklet)} جنيه على واتساب
      </button>
    </div>
  );
}

function BookletCard({ b, onView }: { b: Booklet; onView: (b: Booklet, page: number) => void }) {
  return (
    <article id={`book-${b.id}`} className="flex scroll-mt-20 flex-col gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex gap-3">
        <button onClick={() => onView(b, 1)} aria-label={`غلاف مذكرة ${b.grade} ${langLabel(b.lang)}`} className="w-28 shrink-0 self-start">
          <img src={img(b.id, 1)} alt="" width={760} height={1075} loading="lazy"
                  className="w-full h-auto aspect-[760/1075] object-cover rounded-xl shadow-lg shadow-black/50" />
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <h4 className="text-lg font-black leading-snug">{shortGrade(b.grade)}</h4>
          <p className="mt-0.5 text-xs font-bold leading-5 text-gray-300">{b.subject}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold">{langLabel(b.lang)}</span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold">{b.pages} صفحة</span>
          </div>
          <p className="mt-auto pt-2">
            <span className="block text-xs font-bold text-gray-400">سعر نسخة المدرس</span>
            <span className="inline-flex items-baseline gap-1.5 rounded-xl bg-orange-500 px-3 py-1 text-slate-950">
              <span className="text-3xl font-black leading-none tabular-nums">{price(b)}</span>
              <span className="text-sm font-black">جنيه</span>
            </span>
          </p>
        </div>
      </div>

      <ul aria-label="محتوى المذكرة" className="space-y-1 text-sm text-gray-300">
        {INSIDE[b.id].map(item => (
          <li key={item} className="flex items-center gap-2"><Check size={14} aria-hidden className="shrink-0 text-emerald-400" /> {item}</li>
        ))}
      </ul>

      <div className="mt-auto grid grid-cols-5 gap-1.5">
        {Array.from({ length: SAMPLES - 1 }, (_, i) => i + 2).map(n => (
          <button key={n} onClick={() => onView(b, n)} aria-label={label(b.id, n)}
                  className="rounded-md overflow-hidden border border-white/15 hover:border-orange-400">
            <img src={thumb(b.id, n)} alt="" width={240} height={340} loading="lazy" className="w-full aspect-[760/1075] object-cover" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onView(b, 3)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 font-black hover:bg-white/15">
          <Eye size={18} aria-hidden /> العينات
        </button>
        <button onClick={() => order(b)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 font-black text-slate-950 hover:bg-emerald-400 active:scale-[.98] transition">
          <MessageCircle size={18} aria-hidden /> اطلبها
        </button>
      </div>
    </article>
  );
}

export default function TeacherSamplesPage() {
  const [open, setOpen] = useState<{ booklet: Booklet; page: number } | null>(null);

  // The viewer gets its own history entry, so the phone's back button closes it and stays on the page.
  const openViewer = (booklet: Booklet, page: number) => {
    window.history.pushState({ ...window.history.state, sampleViewer: true }, '');
    setOpen({ booklet, page });
  };
  const closeViewer = useCallback(() => {
    if (window.history.state?.sampleViewer) window.history.back();
    else setOpen(null);
  }, []);
  useEffect(() => {
    const onPop = () => setOpen(null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // One counted visit per browser session, then show the running total.
  const [visits, setVisits] = useState<number | null>(null);
  useEffect(() => {
    let counted = false;
    try { counted = sessionStorage.getItem('teacher-samples-visit') === '1'; } catch { /* storage blocked */ }
    (counted ? visitsApi.get('teacher-samples') : visitsApi.hit('teacher-samples'))
      .then(n => {
        setVisits(n);
        try { sessionStorage.setItem('teacher-samples-visit', '1'); } catch { /* storage blocked */ }
      }).catch(() => {});
  }, []);
  useEffect(() => {
    const prev = document.title;
    document.title = 'عينات المذكرات للمدرسين | أ/ عامر تمراز';
    return () => { document.title = prev; };
  }, []);

  return (
    <div dir="rtl" className="min-h-screen text-white" style={{ background: BG }}>
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        <Link to="/teachers" className="mb-4 inline-flex min-h-11 items-center gap-2 font-bold text-gray-300 hover:text-white">
          <ArrowRight size={18} aria-hidden /> صفحة المدرسين
        </Link>

        <header className="mb-6 text-center">
          <p className="mb-4 inline-block rounded-full border-2 border-orange-300 bg-orange-500 px-5 py-1.5 text-base font-black text-slate-950">
            صفحة خاصة بالمدرسين
          </p>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">مذكرات المستكشف</h1>
          <p className="mt-2 text-sm font-bold text-orange-300">الفصل الدراسي الثاني 2026-2027</p>
        </header>

        <nav aria-label="المراحل" className="sticky top-0 z-20 -mx-4 mt-6 flex justify-center gap-2 border-b border-white/10 bg-[#0b1120]/95 px-4 py-2 backdrop-blur">
          {STAGES.map(t => (
            <button key={t.key} onClick={() => jumpTo(`stage-${t.key}`)}
                    className="min-h-11 rounded-full border border-white/15 bg-white/5 px-5 font-black hover:border-orange-400 hover:bg-orange-500/20">
              {t.label}
            </button>
          ))}
        </nav>

        {STAGES.map(stage => (
          <section key={stage.key} id={`stage-${stage.key}`} aria-labelledby={`title-${stage.key}`} className="scroll-mt-16 pt-8">
            <h2 id={`title-${stage.key}`} className="border-r-8 border-orange-500 pr-3 text-2xl font-black">{stage.title}</h2>
            {LANGS.map(l => {
              const books = BOOKLETS.filter(b => b.stage === stage.key && b.lang === l.key);
              if (books.length === 0) return null;
              return (
                <div key={l.key} className="mt-5">
                  <h3 className="mb-3 flex items-center gap-3 text-base font-black text-orange-300">
                    {l.label} <span aria-hidden className="h-px flex-1 bg-white/15" />
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {books.map(b => <BookletCard key={b.id} b={b} onView={openViewer} />)}
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        <Link to="/teachers/interactive"
              className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-400/30 bg-orange-500/10 p-5 hover:bg-orange-500/15">
          <span>
            <span className="block text-lg font-black">العرض التفاعلي للفصل باسمك</span>
            <span className="block text-sm font-bold text-gray-300">شرائح متحركة وألعاب وأسئلة جاهزة للشرح.</span>
          </span>
          <span className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-black">اعرف أكتر</span>
        </Link>

        {visits !== null && (
          <div className="fixed bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur border border-white/10 px-3 py-1 text-xs font-bold text-gray-300"
               aria-label={`عدد الزيارات ${visits.toLocaleString('ar-EG')}`}>
            <Eye size={14} aria-hidden /> {visits.toLocaleString('ar-EG')}
          </div>
        )}

        <p className="text-center text-gray-500 text-sm mt-8">أ/ عامر تمراز · منصة الأستاذ عامر تمراز</p>
      </div>
      {open && <Viewer booklet={open.booklet} start={open.page} onClose={closeViewer} />}
    </div>
  );
}
