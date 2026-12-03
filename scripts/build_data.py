"""Converte textos bíblicos brutos em JSON compacto por livro: src/data/bibles/<versao>/<n>.json
Uso: python3 -I scripts/build_data.py <pasta_com_acf.json,aa.json,KJV.json,ASV.json>"""
import json, os, re, sys
src, out = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'data', 'bibles')
def pt(f): return [b['chapters'] for b in json.load(open(os.path.join(src, f), encoding='utf-8-sig'))]
def en(f):
    d = json.load(open(os.path.join(src, f), encoding='utf-8'))
    return [[[re.sub(r'\s+', ' ', re.sub(r'\{[^}]*\}', '', v['text'])).strip() for v in c['verses']] for c in b['chapters']] for b in d['books']]
versions = {'acf': pt('acf.json'), 'ara': pt('aa.json'), 'kjv': en('KJV.json'), 'asv': en('ASV.json')}
for ver, books in versions.items():
    assert len(books) == 66, (ver, len(books))
    d = os.path.join(out, ver); os.makedirs(d, exist_ok=True)
    n = 0
    for i, ch in enumerate(books):
        json.dump(ch, open(os.path.join(d, f'{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        n += sum(len(c) for c in ch)
    print(ver, len(books), 'livros', n, 'versículos')
# registry com require estático (Metro exige caminhos literais)
lines = ["// GERADO por scripts/build_data.py — não editar", "export const loaders: Record<string, (() => string[][])[]> = {"]
for ver in versions:
    lines.append(f"  {ver}: [" + ", ".join(f"() => require('./{ver}/{i}.json')" for i in range(66)) + "],")
lines.append("};")
open(os.path.join(out, 'registry.ts'), 'w').write("\n".join(lines) + "\n")
