# Minha Bíblia

App de Bíblia pessoal para Android (React Native / Expo), offline e muito personalizável: temas, presets, fontes, cores de destaque, grifos com categorias, notas, comparação de versões, abas de leitura e detecção de fala.

Versões: ACF, AA, KJV, ASV e WEB.

## Instalar
Baixe o `.apk` na página de **Releases** (ou instale pela sua loja de apps apontando para este repositório).

## Publicar uma nova versão
```bash
git tag v0.6.0
git push origin v0.6.0
```
O workflow `Release APK` compila e cria a release com o `.apk` anexado. A tag vira o `versionName` do app.

### Chave fixa (para o botão "Atualizar" funcionar)
O Android só atualiza por cima se o APK for assinado sempre com a mesma chave. Gere uma uma vez e guarde como secret `KEYSTORE_BASE64`:
```bash
keytool -genkeypair -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Minha Biblia"
base64 -w0 debug.keystore
```
Cole a saída em *Settings › Secrets and variables › Actions › New repository secret* com o nome `KEYSTORE_BASE64`. Não comite o arquivo `.keystore`.

## Desenvolvimento
```bash
cd app && npm install && npx expo start
```
