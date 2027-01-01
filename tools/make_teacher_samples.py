# Builds the watermarked sample pages shown on /teacher-samples.
# Re-run after a booklet is updated:  python -X utf8 tools/make_teacher_samples.py
from pathlib import Path

import sys

import pymupdf
from PIL import Image

SRC = Path(r'G:\الترم التاني 2027\مذكرات المستكشف')
OUT = Path(__file__).resolve().parent.parent / 'Frontend' / 'public' / 'teacher-samples'
BOOKS = {
    'prim4-ar': r'رابعة ابتدائي عربي\تكنولوجيا رابعة ابتدائي عربي - ترم 2.pdf',
    'prim5-ar': r'خامسة ابتدائي عربي\تكنولوجيا خامسة ابتدائي عربي - ترم 2.pdf',
    'prim5-en': r'خامسة ابتدائي لغات\ICT خامسة ابتدائي لغات - ترم 2.pdf',
    'prim6-ar': r'سادسة ابتدائي عربي\تكنولوجيا سادسة ابتدائي عربي - ترم 2.pdf',
    'prim6-en': r'سادسة ابتدائي لغات\ICT سادسة ابتدائي لغات - ترم 2.pdf',
    'prep1-ar': r'أولى إعدادي عربي\كمبيوتر أولى إعدادي عربي - ترم 2.pdf',
    'prep1-en': r'أولى إعدادي لغات\ICT أولى إعدادي لغات - ترم 2.pdf',
    'prep2-ar': r'تانية إعدادي عربي\كمبيوتر تانية إعدادي عربي - ترم 2.pdf',
    'prep2-en': r'تانية إعدادي لغات\ICT تانية إعدادي لغات - ترم 2.pdf',
    'sec1-ar': r'أولى ثانوي عربي\برمجة أولى ثانوي عربي - ترم 2.pdf',
    'sec1-en': r'أولى ثانوي لغات\برمجة أولى ثانوي لغات - ترم 2.pdf',
    'sec2-ar': r'تانية ثانوي عربي\برمجة تانية ثانوي عربي - ترم 2.pdf',
    'sec2-en': r'تانية ثانوي لغات\برمجة تانية ثانوي لغات - ترم 2.pdf',
}
# Hand-picked pages (1-based), in the order of the labels in TeacherSamplesPage.tsx:
# cover, contents, then explanation / questions / test / answers (where the booklet has them).
PICKS = {
    'prim4-ar': [1, 3, 5, 7, 101, 119],
    'prim5-ar': [1, 3, 5, 7, 101, 119],
    'prim6-ar': [1, 3, 5, 7, 101, 119],
    'prim5-en': [1, 3, 5, 9, 127, 139],
    'prim6-en': [1, 3, 5, 9, 127, 139],
    'prep1-ar': [1, 2, 4, 45, 12, 14],
    'prep1-en': [1, 2, 4, 45, 12, 14],
    'prep2-ar': [1, 2, 4, 7, 9, 101],
    'prep2-en': [1, 2, 4, 9, 12, 116],
    'sec1-ar': [1, 2, 3, 7, 21, 48],
    'sec1-en': [1, 2, 3, 8, 23, 55],
    'sec2-ar': [1, 2, 4, 15, 47, 157],
    'sec2-en': [1, 2, 4, 15, 48, 169],
}
# Badges that promise something teachers do not get, as (booklet, page): box in page fractions.
ERASE = {
    ('prim6-ar', 1): (0.04, 0.565, 0.345, 0.775),  # "homework notebook as a gift" (Amer's own students only)
}
FONTS = Path(__file__).resolve().parent / 'fonts'
WIDTH = 1300  # sharp enough to zoom into on a phone
THUMB = 240
SCALE = WIDTH / 760  # the watermark was tuned at 760px


def stamp():
    """The watermark text in Cairo, shaped by MuPDF (handles Arabic without extra libraries)."""
    page = pymupdf.open().new_page(width=440, height=80)
    page.insert_htmlbox(page.rect, '<div dir="rtl" style="font-family:Cairo;font-size:32px;color:#1e285a;'
                                   'text-align:center">عينة • أ/ عامر تمراز</div>',
                        css='@font-face {font-family: Cairo; src: url(Cairo-800.ttf);}',
                        archive=pymupdf.Archive(str(FONTS)))
    pix = page.get_pixmap(alpha=True)
    img = Image.frombytes('RGBA', (pix.width, pix.height), pix.samples)
    img.putalpha(img.getchannel('A').point(lambda v: v * 46 // 255))
    return img


STAMP = stamp()


def watermark(img):
    mark = STAMP.resize((round(STAMP.width * SCALE), round(STAMP.height * SCALE)), Image.LANCZOS)
    step_x, step_y = round(440 * SCALE), round(230 * SCALE)
    layer = Image.new('RGBA', (img.width * 2, img.height * 2), (0, 0, 0, 0))
    for row, y in enumerate(range(0, layer.height - mark.height, step_y)):
        for x in range((row % 2) * (step_x // 2), layer.width - mark.width, step_x):
            layer.alpha_composite(mark, (x, y))
    layer = layer.rotate(32, resample=Image.BICUBIC)
    left, top = (layer.width - img.width) // 2, (layer.height - img.height) // 2
    layer = layer.crop((left, top, left + img.width, top + img.height))
    return Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')


# pass booklet ids to rebuild only those
for book_id, rel in ((i, BOOKS[i]) for i in (sys.argv[1:] or BOOKS)):
    doc = pymupdf.open(SRC / rel)
    folder = OUT / book_id
    folder.mkdir(parents=True, exist_ok=True)
    for n, number in enumerate(PICKS[book_id], 1):
        page = doc[number - 1]
        if (book_id, number) in ERASE:
            x0, y0, x1, y1 = ERASE[book_id, number]
            w, h = page.rect.width, page.rect.height
            page.add_redact_annot(pymupdf.Rect(x0 * w, y0 * h, x1 * w, y1 * h), fill=False)
            page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE,
                                  graphics=pymupdf.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED)
        zoom = WIDTH / page.rect.width
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
        clean = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        img = watermark(clean)
        img.save(folder / f'{n}.webp', 'WEBP', quality=62, method=6)
        img.resize((THUMB, round(THUMB * img.height / img.width)), Image.LANCZOS).save(
            folder / f't{n}.webp', 'WEBP', quality=70, method=6)
    print(book_id, len(doc), 'pages; samples:', PICKS[book_id])
