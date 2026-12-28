/* Configuração do Firebase (Console do Firebase › Configurações do projeto › Seus apps › App da Web).
   Esses valores são públicos por natureza: quem protege os dados são as regras em firestore.rules.
   Com null, o app funciona sem conta, com os dados só no aparelho. */
// authDomain é o endereço do próprio app, por causa do Safari no iPhone: ele bloqueia login que passa por outro domínio.
window.QF_FIREBASE = {
  apiKey: 'AIzaSyCM3an6O1QD0DLwFCP8EHHGkLIPXP5rHTA',
  authDomain: 'quem-fica.web.app',
  projectId: 'quem-fica',
  storageBucket: 'quem-fica.firebasestorage.app',
  messagingSenderId: '1089161643032',
  appId: '1:1089161643032:web:e2c63d765d5c3b5db0af6d'
};
/* Aviso no celular: chave pública "Web Push" (Console › Configurações do projeto › Cloud Messaging › Certificados push da Web).
   Com null, o botão "Avisar no celular" não aparece. Passo a passo em docs/FIREBASE.md. */
window.QF_VAPID = null;
