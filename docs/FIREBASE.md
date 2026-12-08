# Ligar o login com Google e o banco (Firebase)

Enquanto `web/firebase-config.js` estiver com `null`, o app funciona como na v0.3: sem conta, dados só no aparelho.
Para ligar o grupo compartilhado, siga os passos abaixo uma vez. Tudo cabe no plano grátis (Spark).

## 1. Criar o projeto

1. Abra https://console.firebase.google.com e clique em **Criar projeto**. Nome sugerido: `quem-fica`.
2. Google Analytics: pode desligar.

## 2. Ligar o login com Google

1. **Authentication › Começar › Método de login › Google › Ativar.**
2. Escolha o e-mail de suporte e salve.
3. **Authentication › Configurações › Domínios autorizados:** adicione o domínio da Vercel (ex.: `quem-fica.vercel.app`) e o domínio próprio, se tiver.

## 3. Criar o banco

1. **Firestore Database › Criar banco de dados**, local `southamerica-east1` (São Paulo), **modo de produção**.
2. As regras de verdade estão em `firestore.rules` e sobem no passo 5.

## 4. Colar a configuração no app

1. **Configurações do projeto (engrenagem) › Seus apps › Web (`</>`)**. Apelido `quem-fica-web`, sem Hosting.
2. Copie o objeto `firebaseConfig` para `web/firebase-config.js`:

```js
window.QF_FIREBASE = {
  apiKey: '...',
  authDomain: 'quem-fica.vercel.app',   // ver passo 6
  projectId: '...',
  appId: '...'
};
```

Esses valores **não são segredo**: vão para o navegador de qualquer jeito. Quem protege os dados são as regras do Firestore.

## 5. Subir as regras

No terminal, na pasta do projeto:

```bash
npx firebase-tools login
npx firebase-tools use --add          # escolha o projeto e dê o apelido "default"
npx firebase-tools deploy --only firestore:rules
```

Toda vez que mudar `firestore.rules`, rode o último comando de novo.

## 6. Login funcionando no iPhone

O Safari bloqueia o login quando ele acontece em outro domínio (`<projeto>.firebaseapp.com`).
A solução é fazer o login passar pelo próprio domínio do app:

1. Em `web/firebase-config.js`, use o domínio da Vercel em `authDomain` (como no exemplo acima).
2. Em `vercel.json`, adicione dentro do objeto principal (troque `SEU-PROJETO` pelo `projectId`):

```json
"rewrites": [
  { "source": "/__/auth/:path*", "destination": "https://SEU-PROJETO.firebaseapp.com/__/auth/:path*" }
]
```

3. No Google Cloud Console (**APIs e serviços › Credenciais › cliente OAuth "Web client"**),
   adicione em **URIs de redirecionamento autorizados**: `https://quem-fica.vercel.app/__/auth/handler`.

## 7. Conferir

1. Faça o deploy na Vercel e abra o app.
2. Entre com o Google, crie o grupo (dá pra levar os dados que já estão no aparelho) e copie o link de convite.
3. Abra o link em outro celular, entre com outra conta e toque em **Vou** num jogo. Deve aparecer na hora no primeiro celular.

## Testar sem projeto de verdade (emuladores)

Precisa de Java 21 instalado.

```bash
npx firebase-tools emulators:start --project demo-quemfica
python -m http.server 5173 --directory web
```

Abra http://127.0.0.1:5173/?emu. O botão do Google abre uma tela falsa do emulador, onde você cria contas de teste.
Para simular uma segunda pessoa, abra o link de convite em http://localhost:5173 (outro endereço, outra sessão).
