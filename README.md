# Quem Fica

App Android para organizar jogos amadores (vôlei, futebol, basquete, futevôlei...): agenda, presença, sorteio de times com rodízio, placar e estatísticas. A v0.1 não tem login e guarda tudo só no celular.

## Estrutura

- `resenha/index.html` é o protótipo completo, com demo automática.
- `tools/toapp.py` transforma o protótipo na versão do app, sem a demo e sem login.
- `quemfica-app/` é o projeto Capacitor (Android).

## Gerar o APK

```bash
python tools/toapp.py resenha/index.html quemfica-app/www/index.html
cd quemfica-app
npm install
npx cap copy android
cd android
./gradlew assembleDebug   # precisa do JDK 21 em JAVA_HOME
```

O APK sai em `quemfica-app/android/app/build/outputs/apk/debug/app-debug.apk`.
Crie `android/local.properties` com `sdk.dir=` apontando para o seu Android SDK.
