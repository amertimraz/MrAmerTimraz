import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, MessageCircle, X } from 'lucide-react';
import { visitsApi } from '../api/assessments';
import { waLink } from '../data/contact';

// Images live in public/teacher-samples/<id>/1..6.webp (1 is the cover).
// Rebuild them with tools/make_teacher_samples.py after a booklet changes.
type Stage = 'prim' | 'prep' | 'sec';
type Lang = 'ar' | 'en';
interface Booklet { id: string; stage: Stage; lang: Lang; grade: string; subject: string; pages: number; gift?: string }

const ICT = 'تكنولوجيا المعلومات والاتصالات';
const CS = 'الكمبيوتر وتكنولوجيا المعلومات والاتصالات';
const AI = 'البرمجة والذكاء الاصطناعي';

const BOOKLETS: Booklet[] = [
  { id: 'prim4-ar', stage: 'prim', lang: 'ar', grade: 'الصف الرابع الابتدائي', subject: ICT, pages: 122 },
  { id: 'prim5-ar', stage: 'prim', lang: 'ar', grade: 'الصف الخامس الابتدائي', subject: ICT, pages: 122 },
  { id: 'prim5-en', stage: 'prim', lang: 'en', grade: 'الصف الخامس الابتدائي', subject: 'ICT', pages: 146 },
  { id: 'prim6-ar', stage: 'prim', lang: 'ar', grade: 'الصف السادس الابتدائي', subject: ICT, pages: 122, gift: 'معاها كراسة واجب هدية' },
  { id: 'prim6-en', stage: 'prim', lang: 'en', grade: 'الصف السادس الابتدائي', subject: 'ICT', pages: 146 },
  { id: 'prep1-ar', stage: 'prep', lang: 'ar', grade: 'الصف الأول الإعدادي', subject: CS, pages: 64 },
  { id: 'prep2-ar', stage: 'prep', lang: 'ar', grade: 'الصف الثاني الإعدادي', subject: CS, pages: 102 },
  { id: 'sec1-ar', stage: 'sec', lang: 'ar', grade: 'الصف الأول الثانوي', subject: AI, pages: 124 },
  { id: 'sec1-en', stage: 'sec', lang: 'en', grade: 'الصف الأول الثانوي', subject: 'Programming & AI', pages: 124 },
  { id: 'sec2-ar', stage: 'sec', lang: 'ar', grade: 'الصف الثاني الثانوي', subject: AI, pages: 164 },
  { id: 'sec2-en', stage: 'sec', lang: 'en', grade: 'الصف الثاني الثانوي', subject: 'Programming & AI', pages: 176 },
];

const SAMPLES = 6;
const img = (id: string, n: number) => `/teacher-samples/${id}/${n}.webp`;
const BG = 'radial-gradient(circle at 50% -10%, #1e3a5f 0%, #0b1120 55%, #060a14 100%)';

const STAGES: { key: 'all' | Stage; label: string }[] = [
  { key: 'all', label: 'الكل' }, { key: 'prim', label: 'ابتدائي' }, { key: 'prep', label: 'إعدادي' }, { key: 'sec', label: 'ثانوي' },
];
const LANGS: { key: 'all' | Lang; label: string }[] = [
  { key: 'all', label: 'عربي ولغات' }, { key: 'ar', label: 'عربي' }, { key: 'en', label: 'لغات' },
];

const langLabel = (l: Lang) => (l === 'ar' ? 'عربي' : 'لغات');

const order = (b: Booklet) =>
  window.open(
    waLink(`أهلاً أستاذ عامر، أنا مدرس ومهتم بمذكرة الترم الثاني: ${b.grade} (${langLabel(b.lang)}) - ${b.subject}. ممكن تفاصيل السعر وطريقة الطلب؟`),
    '_blank', 'noopener',
  );

function Viewer({ booklet, start, onClose }: { booklet: Booklet; start: number; onClose: () => void }) {
  const [page, setPage] = useState(start);
  const go = (step: number) => setPage(p => ((p - 1 + step + SAMPLES) % SAMPLES) + 1);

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

  const arrow = 'shrink-0 rounded-full bg-white/10 hover:bg-white/20 p-2.5';
  return (
    <div role="dialog" aria-modal="true" aria-label={`عينات ${booklet.grade}`} dir="rtl"
         className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3" onClick={onClose}>
      <div className="flex items-center justify-between gap-3 text-sm font-bold" onClick={e => e.stopPropagation()}>
        <span>{booklet.grade} · {langLabel(booklet.lang)}</span>
        <button onClick={onClose} autoFocus aria-label="إغلاق" className="rounded-full bg-white/10 hover:bg-white/20 p-2.5"><X size={20} /></button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center py-2">
        <img key={page} src={img(booklet.id, page)} alt={`عينة ${page} من ${SAMPLES}`} draggable={false}
             onClick={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}
             className="max-h-full max-w-full object-contain rounded-lg select-none" />
      </div>
      <div className="flex items-center justify-center gap-4" onClick={e => e.stopPropagation()}>
        <button onClick={() => go(-1)} aria-label="الصفحة السابقة" className={arrow}><ChevronRight size={22} /></button>
        <span dir="ltr" className="text-sm font-bold tabular-nums">{page} / {SAMPLES}</span>
        <button onClick={() => go(1)} aria-label="الصفحة التالية" className={arrow}><ChevronLeft size={22} /></button>
      </div>
    </div>
  );
}

export default function TeacherSamplesPage() {
  const [stage, setStage] = useState<'all' | Stage>('all');
  const [lang, setLang] = useState<'all' | Lang>('all');
  const [open, setOpen] = useState<{ booklet: Booklet; page: number } | null>(null);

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

  const shown = BOOKLETS.filter(b => (stage === 'all' || b.stage === stage) && (lang === 'all' || b.lang === lang));
  const chip = (on: boolean) =>
    `px-5 py-2 rounded-full font-bold border transition ${on ? 'bg-orange-500 border-orange-400 text-white' : 'bg-white/5 border-white/15 text-gray-300 hover:bg-white/10'}`;

  return (
    <div dir="rtl" className="min-h-screen text-white" style={{ background: BG }}>
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        <header className="text-center mb-6">
          <p className="inline-block bg-orange-500/15 text-orange-300 border border-orange-400/30 rounded-full px-4 py-1 text-sm font-bold mb-4">
            للمدرسين · الفصل الدراسي الثاني 2026-2027
          </p>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">مذكرات المستكشف</h1>
          <p className="text-gray-300 mt-3 text-sm sm:text-base">شوف صفحات من جوه كل مذكرة، ولو عجبتك كلمنا على واتساب.</p>
        </header>

        <div className="flex flex-wrap justify-center gap-2 mb-3" role="group" aria-label="المرحلة الدراسية">
          {STAGES.map(t => (
            <button key={t.key} aria-pressed={stage === t.key} onClick={() => setStage(t.key)} className={chip(stage === t.key)}>{t.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2 mb-6" role="group" aria-label="لغة الدراسة">
          {LANGS.map(t => (
            <button key={t.key} aria-pressed={lang === t.key} onClick={() => setLang(t.key)} className={chip(lang === t.key)}>{t.label}</button>
          ))}
        </div>

        {shown.length === 0 && <p className="text-center text-gray-300 font-bold py-10">مفيش مذكرة بالاختيار ده.</p>}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map(b => (
            <article key={b.id} className="flex flex-col bg-white/[0.04] border border-white/10 rounded-3xl overflow-hidden hover:border-orange-400/40 transition">
              <button onClick={() => setOpen({ booklet: b, page: 1 })} aria-label={`غلاف مذكرة ${b.grade} ${langLabel(b.lang)}`} className="bg-black/20 p-4">
                <img src={img(b.id, 1)} alt="" width={760} height={1075} loading="lazy"
                     className="w-full max-w-[250px] mx-auto aspect-[760/1075] object-contain rounded-xl shadow-xl shadow-black/50" />
              </button>
              <div className="flex flex-col flex-1 p-4">
                <h2 className="text-xl font-black">{b.grade}</h2>
                <p className="text-orange-300 text-sm font-bold">{b.subject}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  <span className="bg-white/10 rounded-full px-2.5 py-0.5 text-xs font-bold">{langLabel(b.lang)}</span>
                  <span className="bg-white/10 rounded-full px-2.5 py-0.5 text-xs font-bold">{b.pages} صفحة</span>
                  {b.gift && <span className="bg-amber-500/20 text-amber-200 rounded-full px-2.5 py-0.5 text-xs font-bold">{b.gift}</span>}
                </div>

                <div className="grid grid-cols-5 gap-1.5 mt-4">
                  {Array.from({ length: SAMPLES - 1 }, (_, i) => i + 2).map(n => (
                    <button key={n} onClick={() => setOpen({ booklet: b, page: n })} aria-label={`عينة ${n}`}
                            className="rounded-md overflow-hidden border border-white/15 hover:border-orange-400">
                      <img src={img(b.id, n)} alt="" width={760} height={1075} loading="lazy" className="w-full aspect-[760/1075] object-cover" />
                    </button>
                  ))}
                </div>

                <div className="mt-auto pt-4 space-y-2">
                  <button onClick={() => setOpen({ booklet: b, page: 2 })}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 font-black">
                    <Eye size={18} /> شوف العينات
                  </button>
                  <button onClick={() => order(b)}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[.98] transition px-4 py-3 font-black shadow-lg shadow-emerald-900/40">
                    <MessageCircle size={20} /> اسأل عن السعر على واتساب
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {visits !== null && (
          <div className="fixed bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur border border-white/10 px-3 py-1 text-xs font-bold text-gray-300"
               aria-label={`عدد الزيارات ${visits.toLocaleString('ar-EG')}`}>
            <Eye size={14} aria-hidden /> {visits.toLocaleString('ar-EG')}
          </div>
        )}

        <p className="text-center text-gray-500 text-sm mt-8">أ/ عامر تمراز · منصة الأستاذ عامر تمراز</p>
      </div>
      {open && <Viewer booklet={open.booklet} start={open.page} onClose={() => setOpen(null)} />}
    </div>
  );
}
