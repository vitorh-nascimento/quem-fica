# Quem Fica

App Android para organizar jogos amadores (vôlei, futebol, basquete, futevôlei...): agenda, presença, sorteio de times com rodízio, placar e estatísticas. Feito pro Brasil: R$, datas dd/mm e horário 24h. A v0.2 não tem login e guarda tudo só no celular.

## Estrutura

- `quemfica-app/www/index.html` é o código do app (HTML, CSS e JS num arquivo só). Edite aqui.
- `quemfica-app/` é o projeto Capacitor (Android).
- `resenha/index.html` é o protótipo antigo com demo automática e login de mentira. Ficou congelado e não acompanha mais o app.

## Gerar o APK

```bash
cd quemfica-app
npm install
npx cap copy android
cd android
./gradlew assembleDebug   # precisa do JDK 21 em JAVA_HOME
```

O APK sai em `quemfica-app/android/app/build/outputs/apk/debug/app-debug.apk`.
Crie `android/local.properties` com `sdk.dir=` apontando para o seu Android SDK.
