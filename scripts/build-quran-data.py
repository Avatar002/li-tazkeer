#!/usr/bin/env python3
"""Builds resources/data/{quran.json,tafsir/*,translations/*} from the open fawazahmed0/quran-api dataset
(Tanzil-derived Uthmani text, King Fahd Complex & Jalalayn tafsir, Saheeh International, Julio Cortes).
Usage: python3 scripts/build-quran-data.py   (needs internet; stdlib only)"""
import json, os, re, sys, urllib.request

BASE = 'https://raw.githubusercontent.com/fawazahmed0/quran-api/1'
OUT = os.path.join(os.path.dirname(__file__), '..', 'resources', 'data')
MARKS = re.compile('[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200a\u2060]')

NAME_MARKS = re.compile('[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]')

def clean_name(raw):
    """Plain surah name: keep hamza/madda letters, drop vowel marks and case endings."""
    raw = raw.replace('ا\u0653', 'آ').replace('ا\u0654', 'أ').replace('ا\u0655', 'إ').replace('و\u0654', 'ؤ').replace('ي\u0654', 'ئ')
    raw = NAME_MARKS.sub('', raw).replace('\u0671', 'ا')
    return re.sub(r'\s+', ' ', raw.replace('سورة', '', 1)).strip()

# Standard modern spellings (the source's Uthmani-orthography names, e.g. "ال عمرن", are unreadable in a UI list).
SURAH_NAMES = 'الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس'.split('|')

def fold(x):
    return MARKS.sub('', x).replace('\u0671', 'ا').replace('\u06cc', 'ي').replace('\u0640', '')

def get(path):
    with urllib.request.urlopen(f'{BASE}/{path}', timeout=120) as r:
        return json.load(r)

def dump(obj, rel):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{rel}: {os.path.getsize(p) / 1e6:.2f} MB')

info = get('info.json')
text = {(v['chapter'], v['verse']): v['text'].strip() for v in get('editions/ara-qurankhaledhosn.json')['quran']}

import difflib
simple = {(v['chapter'], v['verse']): v['text'].strip() for v in get('editions/ara-quransimple.json')['quran']}

surahs, ayahs = [], []
for ch in info['chapters']:
    n = ch['chapter']
    name_ar = SURAH_NAMES[n - 1]
    # Guard against typos: the canonical name must resemble the source's name (Ghafir/Al-Insan are known alternates).
    sim = difflib.SequenceMatcher(None, clean_name(ch['arabicname']), name_ar).ratio()
    assert sim > 0.55 or n in (40, 76), (n, name_ar, clean_name(ch['arabicname']), sim)
    surahs.append({'number': n, 'nameAr': name_ar, 'nameEn': ch['name'],
                   'revelation': 'meccan' if ch['revelation'] == 'Mecca' else 'medinan', 'ayahCount': len(ch['verses'])})
    for v in ch['verses']:
        t = text[(n, v['verse'])]
        # The source prepends the basmala to verse 1 of most surahs; it is not part of the verse, so drop it
        # (the reader shows the basmala as a heading instead). Surah 1 keeps it: there it is verse 1.
        if v['verse'] == 1 and n not in (1, 9):
            words = t.split(' ')
            assert fold(' '.join(words[:4])) == 'بسم الله الرحمن الرحيم', (n, words[:4])
            t = ' '.join(words[4:])
        st = simple[(n, v['verse'])]
        if v['verse'] == 1 and n not in (1, 9):
            sw = st.split(' ')
            assert fold(' '.join(sw[:4])) == 'بسم الله الرحمن الرحيم', (n, sw[:4])
            st = ' '.join(sw[4:])
        ayahs.append({'surah': n, 'ayah': v['verse'], 'juz': v['juz'], 'page': v['page'], 'text': t, 'search': st})

assert len(surahs) == 114 and len(ayahs) == 6236
assert {a['juz'] for a in ayahs} == set(range(1, 31)) and max(a['page'] for a in ayahs) == 604
assert all(a['text'] and a['search'] for a in ayahs)
dump({'surahs': surahs, 'ayahs': ayahs}, 'quran.json')

def texts(edition, meta, rel):
    q = get(f'editions/{edition}.json')['quran']
    entries = [{'surah': v['chapter'], 'ayah': v['verse'], 'text': v['text'].strip()} for v in q]
    assert len(entries) == 6236 and all(e['text'] for e in entries)
    dump({**meta, 'entries': entries}, rel)

texts('ara-kingfahadquranc', {'id': 'muyassar', 'name': 'التفسير الميسر', 'lang': 'ar', 'author': 'مجمع الملك فهد لطباعة المصحف الشريف'}, 'tafsir/muyassar.json')
texts('ara-jalaladdinalmah', {'id': 'jalalayn', 'name': 'تفسير الجلالين', 'lang': 'ar', 'author': 'جلال الدين المحلي وجلال الدين السيوطي'}, 'tafsir/jalalayn.json')
texts('eng-ummmuhammad', {'id': 'sahih-intl', 'name': 'Saheeh International', 'lang': 'en', 'author': 'Saheeh International'}, 'translations/en-sahih-international.json')
texts('spa-juliocortes', {'id': 'cortes', 'name': 'Julio Cortés', 'lang': 'es', 'author': 'Julio Cortés'}, 'translations/es-cortes.json')
