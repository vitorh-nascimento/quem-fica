# Ligar o login com Google e o banco (Firebase)

Enquanto `web/firebase-config.js` estiver com `null`, o app funciona como na v0.3: sem conta, dados só no aparelho.
Para ligar o grupo compartilhado, siga os passos abaixo uma vez. Tudo cabe no plano grátis (Spark).

## 1. Criar o projeto

1. Abra https://console.firebase.google.com e clique em **Criar projeto**. Nome sugerido: `quem-fica`.
2. Google Analytics: pode desligar.

## 2. Ligar o login com Google

1. **Authentication › Começar › Método de login › Google › Ativar.**
2. Escolha o e-mail de suporte e salve.
3. **Authentication › Configurações › Domínios autorizados:** adicione o domínio da Vercel (ex.: `quem-fica-app.vercel.app`) e o domínio próprio, se tiver. Confira o endereço no painel da Vercel: sem o `-app`, o endereço é de outro site e não deve ser autorizado.

## 3. Criar o banco

1. **Firestore Database › Criar banco de dados**, local `southamerica-east1` (São Paulo), **modo de produção**.
2. As regras de verdade estão em `firestore.rules` e sobem no passo 5.

## 4. Colar a configuração no app

1. **Configurações do projeto (engrenagem) › Seus apps › Web (`</>`)**. Apelido `quem-fica-web`, sem Hosting.
2. Copie o objeto `firebaseConfig` para `web/firebase-config.js`:

```js
window.QF_FIREBASE = {
  apiKey: '...',
  authDomain: 'quem-fica-app.vercel.app',   // ver passo 6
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

> Regras publicadas em 13/12/2026 (criador mexe no próprio jogo). Ainda não testadas com uma conta que só joga.

> **Pix no jogo (sessão 3):** publicado em 13/12/2026. As regras de "sem conta" (sessão 4) vieram depois: publique de novo o arquivo atual (passo 5). O jogo ganhou os campos `pix`, `pixn` e `pixc` (chave, nome e cidade de quem recebe), aceitos em `criaJogo` e `mexeMeuJogo`.
> "Já paguei" não precisou de regra nova: fica na presença do próprio jogador (`presencas/{jogo@data}.r[pid].pg = 1`), que ele já pode gravar. O app lê isso só como "Avisou que pagou"; quem marca "Pago" continua sendo o organizador (`e.paid`).

### Testar as regras antes de publicar

```bash
npm run test:regras
```

Sobe o emulador do Firestore, tenta os ataques conhecidos e o uso normal, e desliga. Campo novo no perfil, no jogo, no lance ou na partida precisa entrar também em `firestore.rules`, senão a gravação é negada.

Limites que as regras impõem:
- Quem marca o placar só grava o dia de hoje (com folga até a manhã seguinte), um lance ou partida por vez (também para desfazer ou corrigir), e não apaga partida terminada.
- Cada um escolhe quem é na lista uma vez, e só um nome livre. Trocar é com o organizador. Em grupo com mais de 50 pessoas, só o organizador liga a conta a um nome que já está na lista.
- Tirar alguém do grupo troca o link de convite.
- Quem sai do grupo pode tirar junto só o próprio nome da lista. O dono só passa o grupo saindo dele, pra alguém do grupo com conta Google que não entrou só pra um jogo (é o que o **Excluir minha conta** usa).
- Convite trocado fica desativado, sem o nome do grupo. O código não é apagado nem volta a valer, em nenhum grupo.

## Confirmar só com o nome (sem conta Google)

Quem abre o link de um jogo (`?c=...&j=...`) pode tocar em **Confirmar só com meu nome**. O app usa o login anônimo do Firebase: a pessoa ganha uma identidade sem e-mail, entra como **visitante só daquele jogo** e já toca em Vou/Não vou. O organizador vê a etiqueta **sem conta** ao lado do nome na lista do jogo.

**Primeiro publique as regras, depois ligue o Anônimo.** Com as regras antigas, quem entra sem conta poderia virar membro comum e criar grupo.

1. Publicar: `npx.cmd firebase-tools deploy --only firestore:rules`

Depois, ligar uma vez no Console:

2. https://console.firebase.google.com › seu projeto › **Authentication**.
3. Aba **Método de login** (Sign-in method) › **Adicionar novo provedor** › **Anônimo**.
4. Ative a chave e clique em **Salvar**.

Enquanto não ligar, o botão aparece mas avisa "Entrar só com o nome ainda não está ligado. Entre com o Google por enquanto."

O que as regras garantem:
- Quem entrou sem conta só entra no grupo marcado como visitante (`perfis[uid].visitante == true`). Como visitante, não cria jogo e não deixa de ser visitante sozinho; só o organizador passa pra galera.
- Quem entrou sem conta não cria grupo (senão qualquer um criaria grupos sem limite).
- O resto vale igual a qualquer visitante: lê o grupo, grava só o próprio perfil e a própria presença.

Limites:
- A identidade sem conta fica só naquele navegador. Limpar os dados do navegador, trocar de celular ou "Sair" faz a pessoa não conseguir mais mudar a resposta (a resposta fica). Se entrar de novo, aparece um segundo nome igual na lista; o organizador apaga o velho.
- Link do grupo todo (sem `&j=`) continua pedindo Google: visitante sem jogo não teria o que ver.
- A etiqueta "sem conta" vem do perfil (`semConta`), que a própria pessoa grava; é só um aviso, não segurança.
- Ainda não tem "virar conta Google depois". Dá pra fazer com `linkWithPopup` (mantém o mesmo uid, então a presença fica), mas precisa de um botão novo.

## Avisos no celular (opcional, precisa do plano Blaze)

Sem fazer nada, o app já mostra **Novidades** na Agenda ao abrir: jogo cancelado, vaga que abriu pra você e jogo novo. Isso é calculado no próprio celular (compara com o que ele viu da última vez) e não precisa de servidor.

Para o aviso chegar **com o app fechado** (notificação do celular), falta ligar três coisas. O código já está pronto: `C.pushOn` em `web/cloud.js`, o `push` em `web/sw.js` e as funções em `functions/index.js`.

1. **Chave Web Push.** Console › Configurações do projeto (engrenagem) › **Cloud Messaging** › **Certificados push da Web** › **Gerar par de chaves**. Copie a chave pública para `web/firebase-config.js`: `window.QF_VAPID = 'B...';`. Enquanto for `null`, o botão "Avisar no celular" não aparece.
2. **Plano Blaze.** Console › canto de baixo à esquerda › **Fazer upgrade** › Blaze (pede cartão). Para um grupo de racha o uso fica dentro da cota grátis das Cloud Functions; dá pra pôr um alerta de orçamento de R$ 5 em **Uso e faturamento**.
3. **Publicar as funções** (na pasta do projeto):

```bash
cd functions
npm install
cd ..
npx.cmd firebase-tools deploy --only functions
```

4. Atualize `web/privacidade.html`: o app passa a guardar o código de aviso de cada aparelho.
5. Faça o deploy na Vercel (a chave nova precisa chegar no app) e, no celular, toque em **Avisar no celular** na Agenda.

O que cada função faz:
- `avisaJogos` (quando muda o grupo): jogo novo → avisa a galera (menos quem criou); data nova em `cx` → avisa que o jogo foi cancelado.
- `avisaVaga` (quando muda uma presença): quem estava na lista de espera e passou pra confirmado recebe "Abriu vaga". O cálculo é uma cópia do `derive()` do `app.js`: se mudar lá, mude em `functions/index.js`.

Limites:
- **iPhone:** só funciona com o app adicionado à Tela de Início (iOS 16.4 ou mais novo). No Safari normal o botão não aparece.
- O token do aparelho fica em `usuarios/{uid}.fcm`, que só a própria pessoa lê (as regras atuais já permitem, não precisa publicar regra nova). Tokens que deixaram de valer são apagados pela função.
- Jogo criado pelo organizador (sem `by`) avisa todo mundo, inclusive ele. Aumentar as vagas editando o jogo não manda "Abriu vaga" (só a Novidades do app mostra).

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
   adicione em **URIs de redirecionamento autorizados**: `https://quem-fica-app.vercel.app/__/auth/handler`.

### Endereço do Firebase Hosting (quem-fica.web.app)

O `firebase.json` já publica a pasta `web/` com os mesmos cabeçalhos do `vercel.json`. Mudou um, mude o outro.

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials?project=quem-fica), abra o cliente OAuth "Web client" e adicione em **URIs de redirecionamento autorizados**: `https://quem-fica.web.app/__/auth/handler`. Não apague os que já estão lá. Sem isso, o Google recusa o login nesse endereço (`redirect_uri_mismatch`, conferido em 28/12/2026).
2. Publique: `npx.cmd firebase-tools deploy --only hosting`. Isso não mexe na Vercel nem no banco.
3. No celular, abra https://quem-fica.web.app, entre com o Google e abra um convite.

O domínio já está autorizado no login e a chave já aceita esse endereço. A Vercel publica sozinha a cada merge na `main`; o Firebase Hosting, só com o comando do passo 2.

## 7. Conferir

1. Faça o deploy na Vercel e abra o app.
2. Entre com o Google, crie o grupo (dá pra levar os dados que já estão no aparelho) e copie o link de convite.
3. Abra o link em outro celular, entre com outra conta e toque em **Vou** num jogo. Deve aparecer na hora no primeiro celular.

## 8. Limitar a chave

A chave em `web/firebase-config.js` é pública, mas deve funcionar só nos endereços do app.

**Primeiro, veja como está** (só lê, não abre o banco):

```bash
npm run test:chave
```

Se terminar com "A chave só aceita os endereços do app", não precisa mudar nada. Foi o resultado em 26/12/2026.

**Para limitar:**

1. Abra https://console.cloud.google.com/apis/credentials?project=quem-fica e clique na chave que começa com `AIzaSyCM` (costuma se chamar "Browser key"). Tire um print da tela antes de mudar.
2. Em **Restrições do aplicativo**, escolha **Sites** e adicione, um por um:
   - `https://quem-fica-app.vercel.app` e `https://quem-fica-app.vercel.app/*` (o app; o login também passa por ele)
   - `https://quem-fica-mu.vercel.app` e `https://quem-fica-mu.vercel.app/*` (endereço antigo, enquanto estiver no ar)
   - `https://quem-fica.firebaseapp.com` e `https://quem-fica.firebaseapp.com/*` (endereço de login do Firebase, de reserva)
   - `http://localhost:5173` e `http://localhost:5173/*` (testes no computador)
3. Em **Restrições de API**, escolha **Restringir chave** e deixe marcadas pelo menos estas três. Se já houver outras na lista, pode deixar.
   - **Identity Toolkit API** e **Token Service API** (login)
   - **Google Cloud Firestore API** (dados do grupo)
4. Clique em **Salvar** e espere 5 minutos.

**Para testar depois:** rode `npm run test:chave` de novo e, no app, saia da conta e confira:

1. Entrar com o Google.
2. Abrir um link de convite.
3. Em uma janela anônima, abrir o link de um jogo e entrar só com o nome.
4. Marcar um lance no placar e ver aparecer em outro aparelho.

**Para desfazer:** na mesma tela, escolha **Nenhum** em Restrições do aplicativo, volte as APIs como estavam no print e clique em **Salvar**.

Com a chave limitada, o login não funciona nas prévias da Vercel nem abrindo pelo IP do computador. Se o app ganhar domínio próprio, adicione o endereço novo aqui antes de trocar. Ao ligar os avisos no celular, marque também **Firebase Installations API** e **FCM Registration API**.

## Testar sem projeto de verdade (emuladores)

Precisa de Java instalado (o emulador do Firestore 1.23 pede o Java 25).

```bash
npx firebase-tools emulators:start --project demo-quemfica
python -m http.server 5173 --directory web
```

Abra http://127.0.0.1:5173/?emu. O botão do Google abre uma tela falsa do emulador, onde você cria contas de teste.
Para simular uma segunda pessoa, abra o link de convite em http://localhost:5173 (outro endereço, outra sessão).
