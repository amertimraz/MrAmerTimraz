# Builds the watermarked sample pages shown on /teacher-samples.
# Re-run after a booklet is updated:  python -X utf8 tools/make_teacher_samples.py
import random
from pathlib import Path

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
    'prep2-ar': r'تانية إعدادي عربي\كمبيوتر تانية إعدادي عربي - ترم 2.pdf',
    'sec1-ar': r'أولى ثانوي عربي\برمجة أولى ثانوي عربي - ترم 2.pdf',
    'sec1-en': r'أولى ثانوي لغات\برمجة أولى ثانوي لغات - ترم 2.pdf',
    'sec2-ar': r'تانية ثانوي عربي\برمجة تانية ثانوي عربي - ترم 2.pdf',
    'sec2-en': r'تانية ثانوي لغات\برمجة تانية ثانوي لغات - ترم 2.pdf',
}
# unit divider pages say nothing about the content: swap them for the page named here
SWAP = {'sec2-ar': {3: 7, 24: 25}, 'sec2-en': {3: 7}}  # 1-based page numbers
WIDTH = 760  # readable on a phone, too small to print as a real booklet


def stamp():
    """The watermark text, shaped by MuPDF (handles Arabic without extra libraries)."""
    page = pymupdf.open().new_page(width=440, height=70)
    page.insert_htmlbox(page.rect, '<div dir="rtl" style="font-size:34px;font-weight:bold;color:#1e285a;'
                                   'text-align:center">عينة • أ/ عامر تمراز</div>')
    pix = page.get_pixmap(alpha=True)
    img = Image.frombytes('RGBA', (pix.width, pix.height), pix.samples)
    img.putalpha(img.getchannel('A').point(lambda v: v * 46 // 255))
    return img


STAMP = stamp()


def watermark(img):
    layer = Image.new('RGBA', (img.width * 2, img.height * 2), (0, 0, 0, 0))
    for row, y in enumerate(range(0, layer.height - STAMP.height, 230)):
        for x in range((row % 2) * 220, layer.width - STAMP.width, 440):
            layer.alpha_composite(STAMP, (x, y))
    layer = layer.rotate(32, resample=Image.BICUBIC)
    left, top = (layer.width - img.width) // 2, (layer.height - img.height) // 2
    layer = layer.crop((left, top, left + img.width, top + img.height))
    return Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')


for book_id, rel in BOOKS.items():
    doc = pymupdf.open(SRC / rel)
    total = len(doc)
    # cover, contents page, then one random page from each quarter of the book body
    rnd = random.Random(book_id)
    body = range(4, int(total * 0.8))
    step = len(body) // 4
    picks = [0, 2] + [rnd.choice(body[i * step:(i + 1) * step]) for i in range(4)]
    picks = [SWAP.get(book_id, {}).get(p + 1, p + 1) - 1 for p in picks]
    folder = OUT / book_id
    folder.mkdir(parents=True, exist_ok=True)
    for n, index in enumerate(picks, 1):
        page = doc[index]
        zoom = WIDTH / page.rect.width
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
        img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        watermark(img).save(folder / f'{n}.webp', 'WEBP', quality=72, method=6)
    print(book_id, total, 'pages; samples:', [p + 1 for p in picks])
