"""Ajusta o export web do Expo para rodar como página de artefato (caminhos relativos + moldura de celular).
Uso: python3 -I scripts/prep_web.py app/dist-web web-preview"""
import glob, os, re, shutil, sys
src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)
for js in glob.glob(os.path.join(out, '_expo/static/js/web/*.js')):
    t = open(js, encoding='utf-8').read()
    t = t.replace('"/assets/assets/', '"./assets/assets/')
    open(js, 'w', encoding='utf-8').write(t)
# fontes de pacotes ficam em assets/node_modules/..., pasta que o artefato não publica: leva para assets/assets/fonts
nm = os.path.join(out, 'assets/node_modules'); dest = os.path.join(out, 'assets/assets/fonts'); os.makedirs(dest, exist_ok=True)
for f in glob.glob(nm + '/**/*.ttf', recursive=True):
    shutil.move(f, os.path.join(dest, os.path.basename(f)))
shutil.rmtree(nm, ignore_errors=True)
for js in glob.glob(os.path.join(out, '_expo/static/js/web/*.js')):
    t = open(js, encoding='utf-8').read()
    t = re.sub(r'"/assets/node_modules/[^"]*/([^/"]+\.ttf)"', r'"./assets/assets/fonts/\1"', t)
    open(js, 'w', encoding='utf-8').write(t)
h = open(os.path.join(out, 'index.html'), encoding='utf-8').read()
h = h.replace('<!doctype html>', '<!DOCTYPE html>').replace('src="/_expo/static/', 'src="./bundle/')
h = h.replace('<title>Minha Bíblia</title>', '<title>Minha Bíblia</title>\n    <meta name="claude:search" content="Protótipo web de um aplicativo de leitura da Bíblia em português e inglês: leitura por capítulo, destaque de versículos, comentários, comparação de versões, abas, notas e temas claro, papel, escuro e Tokyo Night. Parecido com YouVersion e Bible Gateway, mas com visual limpo e editorial." />')
h = h.replace('</style>', '''input,textarea{outline:none}
      body{background:#E9E5DC;justify-content:center}
      #root{max-width:440px;width:100%;margin:0 auto;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 40px rgba(0,0,0,.12)}
    </style>''', 1)
h = h.replace('body {\n        overflow: hidden;', 'body {\n        display: flex;\n        overflow: hidden;', 1)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(h)
os.rename(os.path.join(out, '_expo/static'), os.path.join(out, 'bundle')); shutil.rmtree(os.path.join(out, '_expo'))
print('ok', sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs) // 1024, 'KB')
