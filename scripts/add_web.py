"""Adiciona a World English Bible (domínio público) a partir de TehShrike/world-english-bible (json por livro, 0.json..65.json).
Uso: python3 -I scripts/add_web.py <pasta>   — depois rode build_data.py-like registry (este script regenera o registry.ts)."""
import json, os, re, sys
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'src', 'data', 'bibles')
d = os.path.join(out, 'web'); os.makedirs(d, exist_ok=True)
total = 0
for i in range(66):
    ch = {}
    for e in json.load(open(os.path.join(src, f'{i}.json'), encoding='utf-8')):
        if 'verseNumber' not in e or 'value' not in e or not e['type'].endswith('text'): continue
        ch.setdefault(e['chapterNumber'], {}).setdefault(e['verseNumber'], []).append(e['value'])
    book = [[re.sub(r'\s+', ' ', ' '.join(ch[c][v])).strip() for v in sorted(ch[c])] for c in sorted(ch)]
    assert [c for c in sorted(ch)] == list(range(1, len(ch) + 1)), i
    total += sum(len(c) for c in book)
    json.dump(book, open(os.path.join(d, f'{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('web', total, 'versículos')
reg = os.path.join(out, 'registry.ts'); s = open(reg).read()
if '  web:' not in s:
    s = s.replace('};', "  web: [" + ", ".join(f"() => require('./web/{i}.json')" for i in range(66)) + "],\n};")
    open(reg, 'w').write(s)
