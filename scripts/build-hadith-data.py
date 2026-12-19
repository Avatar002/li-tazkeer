#!/usr/bin/env python3
"""Builds resources/data/hadith/{bukhari,muslim,nawawi}.json from fawazahmed0/hadith-api (Arabic text only).
Sahih al-Bukhari and Sahih Muslim are the two collections the Ummah has accepted as authentic, so every entry is graded
'sahih'. The Forty of an-Nawawi is graded from the verdict the Imam himself states inside each hadith's text.
Usage: python3 scripts/build-hadith-data.py   (needs internet; stdlib only)"""
import json, os, re, urllib.request

BASE = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions'
OUT = os.path.join(os.path.dirname(__file__), '..', 'resources', 'data', 'hadith')
os.makedirs(OUT, exist_ok=True)

def get(name):
    with urllib.request.urlopen(f'{BASE}/{name}.json', timeout=180) as r:
        return json.load(r)

def cats(mapping):
    out = {}
    for cat, books in mapping.items():
        for b in books:
            out[b] = cat
    return out

BUKHARI = cats({
    'iman': [2, 82, 97], 'knowledge': [3, 65, 66, 95, 96],
    'purity-prayer': list(range(4, 24)), 'zakat-charity': [24], 'hajj': list(range(25, 30)), 'fasting': [30, 31, 32, 33],
    'muamalat': list(range(34, 56)) + [85], 'prophets-sahaba': [59, 60, 61, 62, 63, 64],
    'family': [67, 68, 69, 71], 'akhlaq': [78, 79, 81], 'dhikr-dua': [80],
})
MUSLIM = cats({
    'iman': [1, 46], 'purity-prayer': list(range(2, 12)), 'zakat-charity': [12], 'fasting': [13, 14], 'hajj': [15],
    'family': [16, 17, 18, 19], 'muamalat': [20, 21, 22, 23, 24, 25, 31], 'prophets-sahaba': [43, 44],
    'akhlaq': [38, 39, 45, 49, 55], 'dhikr-dua': [48, 50], 'knowledge': [47, 56],
})

def build(edition, cid, name_ar, name_en, author_ar, author_en, label, mapping):
    d = get(edition)
    books = {int(k): v.strip() for k, v in d['metadata']['sections'].items()}
    items, skipped = [], 0
    for h in d['hadiths']:
        text = h['text'].strip()
        if not text:
            skipped += 1
            continue
        num = h['hadithnumber']
        num = str(int(num)) if float(num).is_integer() else str(num)
        book = h['reference']['book']
        item = {'id': f'{cid}-{num}', 'number': num, 'book': books.get(book) or None, 'grade': 'sahih',
                'sourceRef': f'{name_ar} ({num}) · {label} {num}', 'textAr': text}
        if mapping.get(book):
            item['categories'] = [mapping[book]]
        items.append(item)
    ids = [i['id'] for i in items]
    assert len(ids) == len(set(ids)), 'duplicate ids'
    return {'collection': {'id': cid, 'nameAr': name_ar, 'nameEn': name_en, 'authorAr': author_ar, 'authorEn': author_en}, 'hadiths': items}, skipped

def dump(obj, name):
    p = os.path.join(OUT, name)
    with open(p, 'w', encoding='utf8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{name}: {len(obj["hadiths"])} hadith, {os.path.getsize(p) / 1e6:.2f} MB')

b, sk = build('ara-bukhari', 'bukhari', 'صحيح البخاري', 'Sahih al-Bukhari', 'الإمام محمد بن إسماعيل البخاري', 'Imam Muhammad ibn Ismail al-Bukhari', 'Sahih al-Bukhari', BUKHARI)
print('bukhari skipped (empty in source):', sk); dump(b, 'bukhari.json')
m, sk = build('ara-muslim', 'muslim', 'صحيح مسلم', 'Sahih Muslim', 'الإمام مسلم بن الحجاج النيسابوري', 'Imam Muslim ibn al-Hajjaj al-Naysaburi', 'Sahih Muslim', MUSLIM)
print('muslim skipped (empty in source):', sk); dump(m, 'muslim.json')

# Forty Hadith of an-Nawawi: each hadith carries the Imam's own verdict ("حديث حسن" / "حديث صحيح") or is reported by both Sahihs.
n = get('ara-nawawi')
FOLD = re.compile('[\u064B-\u065F\u0670\u0640]')
nawawi, unresolved = [], []
for h in n['hadiths']:
    if not h['hadithnumber']:
        continue
    t = h['text'].strip()
    f = FOLD.sub('', t)
    if 'حديث حسن' in f or 'حسن صحيح' in f:
        grade = 'hasan'
    elif 'حديث صحيح' in f or ('البخاري' in f and 'مسلم' in f):
        grade = 'sahih'
    elif 'رواه البخاري' in f or 'رواه مسلم' in f or 'متفق عليه' in f:
        grade = 'sahih'
    else:
        unresolved.append(h['hadithnumber'])
        continue
    num = int(h['hadithnumber'])
    nawawi.append({'id': f'nawawi-{num}', 'number': str(num), 'book': None, 'grade': grade,
                   'sourceRef': f'الأربعون النووية ({num}) · Forty Hadith of an-Nawawi {num}', 'textAr': t})
print('nawawi unresolved grades (excluded):', unresolved)
dump({'collection': {'id': 'nawawi', 'nameAr': 'الأربعون النووية', 'nameEn': 'Forty Hadith of an-Nawawi',
                     'authorAr': 'الإمام يحيى بن شرف النووي', 'authorEn': 'Imam Yahya ibn Sharaf an-Nawawi'}, 'hadiths': nawawi}, 'nawawi.json')
