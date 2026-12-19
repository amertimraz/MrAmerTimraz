import { useEffect, useState } from 'react';
import { Check, Eye, MessageCircle } from 'lucide-react';
import { visitsApi } from '../api/assessments';
import { waLink } from '../data/contact';

// To add a grade: drop its cover in public/final-reviews/ and add an entry here.
interface FinalReview {
  id: string;
  stage: 'prim' | 'prep' | 'sec';
  grade: string;
  subject: string;
  term: string;
  cover?: string;
  tagline: string;
  stats: string[];
  includes: string[];
  studentPrice: number;
  teacherPrice: number;
}

const COMMON_SUBJECT = 'تكنولوجيا المعلومات والاتصالات';
const TERM = 'الفصل الدراسي الأول 2026-2027';

const REVIEWS: FinalReview[] = [
  {
    id: 'prim4',
    stage: 'prim',
    grade: 'الصف الرابع الابتدائي',
    subject: COMMON_SUBJECT,
    term: TERM,
    cover: '/final-reviews/prim4.webp',
    tagline: 'كل اللي يحتاجه ابنك قبل الامتحان في مذكرة واحدة!',
    stats: ['وحدتان', '12 درسًا', '121 سؤالًا', '10 نماذج امتحانات', 'حوالي 30 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'ملخص شامل للمنهج كله، بالصور والأيقونات وبأسلوب بسيط يناسب الطالب',
      '121 سؤالًا على المنهج كله: 79 صح وخطأ و42 اختيار من متعدد، مجمّعة من أسئلة الكتاب المدرسي والتقييمات الأسبوعية من غير تكرار',
      '10 نماذج امتحانات كاملة، كل نموذج 15 سؤالًا (7 صح وخطأ + 8 اختيار) بنظام امتحان الترم',
      'نموذج إجابة كامل لكل الأسئلة وكل النماذج',
    ],
    studentPrice: 50,
    teacherPrice: 150,
  },
  {
    id: 'prim5',
    stage: 'prim',
    grade: 'الصف الخامس الابتدائي',
    subject: COMMON_SUBJECT,
    term: TERM,
    cover: '/final-reviews/prim5.webp',
    tagline: 'راجع المنهج كله في وقت قصير وادخل الامتحان وإنت واثق!',
    stats: ['وحدتان', '12 درسًا', '130 سؤالًا', '10 نماذج امتحانات', 'حوالي 35 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'ملخص شامل لكل دروس الترم، منظم بالصور والأيقونات وسهل في المذاكرة',
      '130 سؤالًا على المنهج كله: 61 صح وخطأ و69 اختيار من متعدد، مجمّعة من أسئلة الكتاب المدرسي والتقييمات الأسبوعية، وفيها أسئلة إضافية جديدة من غير تكرار',
      '10 نماذج امتحانات كاملة، كل نموذج 15 سؤالًا بنظام امتحان الترم',
      'نموذج إجابة كامل لكل الأسئلة وكل النماذج',
    ],
    studentPrice: 50,
    teacherPrice: 150,
  },
  {
    id: 'prim6',
    stage: 'prim',
    grade: 'الصف السادس الابتدائي',
    subject: COMMON_SUBJECT,
    term: TERM,
    cover: '/final-reviews/prim6.webp',
    tagline: 'أقوى بنك أسئلة لمنهج سادسة: وحدتان، 12 درسًا!',
    stats: ['وحدتان', '12 درسًا', '168 سؤالًا', '10 نماذج امتحانات', '22 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      '168 سؤالًا على المنهج كله: 99 صح وخطأ و69 اختيار من متعدد، مجمّعة من أسئلة الكتاب المدرسي والتقييمات الأسبوعية، وفيها أسئلة إضافية جديدة من غير تكرار',
      '10 نماذج امتحانات كاملة، كل نموذج 15 سؤالًا (7 صح وخطأ + 8 اختيار) بنظام امتحان الترم',
      'نموذج إجابة كامل لكل الأسئلة وكل النماذج',
    ],
    studentPrice: 50,
    teacherPrice: 150,
  },
  {
    id: 'prep1',
    stage: 'prep',
    grade: 'الصف الأول الإعدادي',
    subject: 'الكمبيوتر وتكنولوجيا المعلومات والاتصالات',
    term: TERM,
    cover: '/final-reviews/prep1.webp',
    tagline: 'مراجعة مرتبة على 9 دروس من المنهج، في ملف واحد جاهز للطباعة',
    stats: ['9 دروس', '233 سؤالًا', '63 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'ملخص كل درس في صفحة واحدة، بنقاط واضحة وجداول بدون حشو',
      'أسئلة صح وغلط، واختر، ومقالي، مرتبة حسب النوع مش حسب الدرس',
      'أسئلة التقييمات الأسبوعية بنصها زي ما نزلت',
      'إجابات المقالي تحت كل سؤال',
      'تصميم ملون ومريح للعين، وعدد صفحات مناسب للطباعة كراسة',
    ],
    studentPrice: 75,
    teacherPrice: 200,
  },
  {
    id: 'prep2',
    stage: 'prep',
    grade: 'الصف الثاني الإعدادي',
    subject: 'الكمبيوتر وتكنولوجيا المعلومات والاتصالات',
    term: TERM,
    cover: '/final-reviews/prep2.webp',
    tagline: 'كل المنهج في ملف واحد، على 8 دروس تغطي الوحدتين الأولى والثانية (تصميم المواقع بـ HTML وCSS)',
    stats: ['8 دروس', 'وحدتان', '276 سؤالًا', '59 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'ملخص مركز لكل درس، وأكواد HTML وCSS متشرحة في جداول بدل ما تتنسخ كاملة',
      'أسئلة صح وغلط، واختر، ومقالي، مرتبة حسب النوع',
      'أسئلة التقييمات الأسبوعية بنصها، وكمان نماذج إجابة للمقالي',
      'تصميم ملون وترتيب مريح في المذاكرة والطباعة',
    ],
    studentPrice: 75,
    teacherPrice: 200,
  },
  {
    id: 'prep3',
    stage: 'prep',
    grade: 'الصف الثالث الإعدادي',
    subject: 'الكمبيوتر وتكنولوجيا المعلومات والاتصالات',
    term: TERM,
    cover: '/final-reviews/prep3.webp',
    tagline: 'ملخص وأسئلة لـ 9 دروس، في ملف واحد، وفيه 581 سؤالًا',
    stats: ['9 دروس', '581 سؤالًا', '80 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'شرح الدروس مختصر ومرتب، ومعاه ملخص أكواد بايثون (Python) لكل درس',
      '581 سؤالًا: صح وغلط، واختر، ومقالي',
      'أسئلة نهاية كل درس من الكتاب المدرسي، وأسئلة التقييمات الأسبوعية',
      'إجابات المقالي موضحة تحت كل سؤال',
      'تنظيم للأكواد وتصميم مريح للطباعة',
    ],
    studentPrice: 100,
    teacherPrice: 250,
  },
  {
    id: 'sec1',
    stage: 'sec',
    grade: 'الصف الأول الثانوي',
    subject: 'البرمجة والذكاء الاصطناعي',
    term: TERM,
    cover: '/final-reviews/sec1.webp',
    tagline: 'كل الوحدات الخمس في ملف واحد، 18 درسًا',
    stats: ['5 وحدات', '18 درسًا', 'أكثر من 300 سؤال', '63 صفحة'],
    includes: [
      'ملف PDF جاهز للطباعة أو المذاكرة من الموبايل',
      'ملخص المنهج لكل درس بشكل منظم وسهل',
      'بنك فيه أكتر من 300 سؤال، موزعة على الوحدات والدروس',
      'أسئلة التقييمات الأسبوعية، وأسئلة الأسبوع 13 كمان',
      'تصميم مميز وجاهز للطباعة',
    ],
    studentPrice: 100,
    teacherPrice: 250,
  },
];

const PAY_NUMBER = '01096066818';

const BG = 'radial-gradient(circle at 50% -10%, #1e3a5f 0%, #0b1120 55%, #060a14 100%)';

const STAGES: { key: 'all' | 'prim' | 'prep' | 'sec'; label: string }[] = [
  { key: 'all', label: 'الكل' }, { key: 'prim', label: 'ابتدائي' }, { key: 'prep', label: 'إعدادي' }, { key: 'sec', label: 'ثانوي' },
];

export default function FinalReviewsPage() {
  const [stage, setStage] = useState<'all' | 'prim' | 'prep' | 'sec'>('all');
  // One counted visit per browser session, then show the running total.
  const [visits, setVisits] = useState<number | null>(null);
  useEffect(() => {
    let counted = false;
    try { counted = sessionStorage.getItem('final-reviews-visit') === '1'; } catch { /* storage blocked */ }
    (counted ? visitsApi.get('final-reviews') : visitsApi.hit('final-reviews'))
      .then(n => {
        setVisits(n);
        try { sessionStorage.setItem('final-reviews-visit', '1'); } catch { /* storage blocked */ }
      }).catch(() => {});
  }, []);
  useEffect(() => {
    const prev = document.title;
    document.title = 'المراجعات النهائية | أ/ عامر تمراز';
    return () => { document.title = prev; };
  }, []);

  const book = (r: FinalReview, who: 'student' | 'teacher') => {
    const price = who === 'student' ? r.studentPrice : r.teacherPrice;
    const label = who === 'student' ? 'طالب' : 'مدرس';
    window.open(
      waLink(`أهلاً أستاذ عامر، عايز أطلب المراجعة النهائية PDF (${r.grade} - ${r.subject}) بسعر ${label}: ${price} جنيه. هحوّل المبلغ على رقم ${PAY_NUMBER} (كاش أو إنستا باي) وهبعتلك صورة التحويل.`),
      '_blank', 'noopener',
    );
  };

  return (
    <div dir="rtl" className="min-h-screen text-white" style={{ background: BG }}>
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        <header className="text-center mb-6">
          <p className="inline-block bg-orange-500/15 text-orange-300 border border-orange-400/30 rounded-full px-4 py-1 text-sm font-bold mb-4">
            الفصل الدراسي الأول
          </p>
          <h1 className="text-3xl sm:text-4xl font-black leading-tight">المراجعات النهائية</h1>
          <p className="text-gray-300 mt-3 text-sm sm:text-base">شرح + أسئلة + نماذج امتحانات، كل اللي تحتاجه قبل الامتحان في ملف PDF واحد.</p>
        </header>

        <div className="max-w-xl mx-auto mb-6 bg-emerald-500/10 border border-emerald-400/30 rounded-2xl px-4 py-3 text-center">
          <p className="text-sm text-gray-300">التحويل <b className="text-emerald-300">كاش</b> أو <b className="text-emerald-300">إنستا باي</b> على الرقم</p>
          <button onClick={() => navigator.clipboard?.writeText(PAY_NUMBER)} title="اضغط للنسخ" dir="ltr"
                  className="text-2xl sm:text-3xl font-black tracking-wider text-white mt-1 select-all">{PAY_NUMBER}</button>
        </div>

        <div className="flex justify-center gap-2 mb-6" role="tablist" aria-label="المرحلة الدراسية">
          {STAGES.map(t => (
            <button key={t.key} role="tab" aria-selected={stage === t.key} onClick={() => setStage(t.key)}
                    className={`px-5 py-2 rounded-full font-bold border transition ${stage === t.key ? 'bg-orange-500 border-orange-400 text-white' : 'bg-white/5 border-white/15 text-gray-300 hover:bg-white/10'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {REVIEWS.filter(r => stage === 'all' || r.stage === stage).map(r => (
            <article key={r.id} className="flex flex-col bg-white/[0.04] border border-white/10 rounded-3xl overflow-hidden hover:border-orange-400/40 transition">
              <div className="relative bg-black/20 p-4">
                <div className="relative w-full max-w-[250px] mx-auto">
                  {r.cover ? (
                    <img src={r.cover} alt={`غلاف المراجعة النهائية ${r.grade}`} width={1414} height={2000} loading="lazy"
                         className="w-full aspect-[1414/2000] object-contain rounded-xl shadow-xl shadow-black/50" />
                  ) : (
                    <div className="w-full aspect-[1414/2000] rounded-xl bg-gradient-to-br from-indigo-800 via-purple-900 to-slate-900 flex flex-col items-center justify-center text-center shadow-xl shadow-black/50">
                      <div className="text-5xl mb-2">📘</div>
                      <div className="text-3xl font-black leading-snug">المراجعة<br />النهائية</div>
                      <div className="mt-3 bg-orange-500 rounded-full px-3 py-0.5 text-sm font-bold">{r.grade}</div>
                    </div>
                  )}
                  <span className="absolute top-2 right-2 bg-red-600 text-white text-xs font-black rounded-full px-2.5 py-1 shadow">PDF</span>
                </div>
              </div>

              <div className="flex flex-col flex-1 p-4">
                <h2 className="text-xl font-black">{r.grade}</h2>
                <p className="text-orange-300 text-sm font-bold">{r.subject}</p>
                <p className="mt-2 text-sm text-gray-300 leading-relaxed">{r.tagline}</p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {r.stats.map(st => (
                    <span key={st} className="bg-white/10 rounded-full px-2.5 py-0.5 text-xs font-bold">{st}</span>
                  ))}
                </div>

                <details className="mt-3 group">
                  <summary className="cursor-pointer text-sm font-bold text-emerald-300 list-none flex items-center gap-1 select-none">
                    <span className="group-open:rotate-90 transition inline-block">◂</span> إيه اللي في الملف؟
                  </summary>
                  <ul className="mt-2 space-y-1.5 text-sm text-gray-200">
                    {r.includes.map(i => (
                      <li key={i} className="flex items-start gap-2">
                        <Check size={16} className="text-emerald-400 shrink-0 mt-0.5" /> <span>{i}</span>
                      </li>
                    ))}
                  </ul>
                </details>

                <div className="mt-auto pt-4 space-y-2">
                  <p className="text-center text-xs font-bold text-gray-400">اختار نسختك واضغط على الزرار للطلب على واتساب 👇</p>
                  <button onClick={() => book(r, 'student')}
                          className="w-full flex items-center justify-between gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[.98] transition px-4 py-3 text-white shadow-lg shadow-emerald-900/40 ring-2 ring-emerald-300/40">
                    <span className="flex items-center gap-2 font-black"><MessageCircle size={20} /> اطلب نسخة الطالب</span>
                    <span className="bg-white/20 rounded-lg px-3 py-1 text-xl font-black">{r.studentPrice} ج</span>
                  </button>
                  <button onClick={() => book(r, 'teacher')}
                          className="w-full flex items-center justify-between gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[.98] transition px-4 py-3 text-white shadow-lg shadow-amber-900/40 ring-2 ring-amber-300/40">
                    <span className="flex items-center gap-2 font-black"><MessageCircle size={20} /> اطلب نسخة المدرس</span>
                    <span className="bg-white/20 rounded-lg px-3 py-1 text-xl font-black">{r.teacherPrice} ج</span>
                  </button>
                  <p className="text-[11px] leading-snug text-amber-200/90 text-center">نسخة المدرس: اسمك ورقمك على كل الصفحات والعلامة المائية</p>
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
    </div>
  );
}
