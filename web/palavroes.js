/* Quem Fica: filtro de palavrões. O app é pra todas as idades.
   QF_PALAVRAO(texto) diz se o texto tem palavrão. Roda só no aparelho: nada é enviado pra fora.
   Pra mudar a lista, é só pôr ou tirar palavras abaixo, separadas por espaço:
   - compara a palavra inteira ("computador" e "disputa" passam) e já aceita o "s" do plural;
   - feminino, "ões" e outras formas precisam estar na lista;
   - acento, maiúscula, letra repetida, letra separada e número no lugar de letra o filtro já entende;
   - nome, sobrenome, bicho e palavra comum ficam de fora de propósito: Pinto, Rola, Pau, Peru, Coco, Veado. */
{
  const LISTA = `
    puta puto putinha putinho putona putão putaria filhodaputa filhadaputa putaquepariu fdp pqp
    caralho caralhinho caralhudo karalho caraio caralio krl crl krlh crlh
    porra poha porrinha
    cu cuzão cuzona cuzões cusão cuzinho
    foda fodão fodona fodões fodase fodasse foder fode fodeu fodendo fodido fodida
    fudeu fuder fude fudendo fudido fudida phoda
    vsf vsfd vtnc vtmnc tnc tmnc
    merda merdinha merdão bosta bostinha bostão cagar caguei cagão cagona cagada
    buceta boceta bucetinha bucetão bucetuda xoxota xota xereca pepeca ppk
    pica pika piroca pirocão pirocudo piroquinha piru cacete kacete caceta
    punheta punheteiro punheteira siririca boquete boqueteira suruba tesão tesudo tesuda
    arrombado arrombada arrombadinho arombado arombada escroto escrota babaca
    corno corna cornudo cornuda vadia vagabunda vagabundo quenga
    viado viadinho viadão boiola baitola traveco retardado retardada mongoloide estuprador
    porn porno pornô pornografia
    fuck fucker fucking fucked motherfucker shit bullshit bitch bitches asshole pussy cunt whore slut nigger nigga
  `;
  // expressões comuns que têm uma palavra da lista dentro
  const PASSA = /\bpica[\s-]*paus?\b/g;

  // sem acento, em minúsculas, sem caractere invisível
  const limpo = t => String(t ?? '').normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase();
  const TROCA = { a: '[a4@]', e: '[e3]', i: '[i1!]', l: '[l1]', o: '[o0]', s: '[s5$]', t: '[t7]' };
  // cada letra vale repetida ("puuuta"), mas nunca a menos que na lista: "Porã" não vira palavrão
  const padrao = p => p.replace(/(.)\1*/g, (r, c) => `${TROCA[c] || c}{${r.length},}`);
  const RE = new RegExp(`^[\\d@$!]*(?:${limpo(LISTA).trim().split(/\s+/).map(padrao).join('|')})(?:[s5$]+)?[\\d@$!]*$`);
  const feia = p => /[a-z]/.test(p) && RE.test(p);

  /* letras soltas em seguida ("p u t a", "p.u.t.a") formam uma palavra; a, e, o na ponta podem ser do resto da frase */
  const soltas = partes => {
    const juntas = []; let seq = '';
    for (const p of [...partes, '--']) if (/^(.)\1*$/.test(p) && p !== '--') seq += p; else { if (seq.length > 1) juntas.push(seq); seq = ''; }
    return juntas.flatMap(j => [j, ...(j.length > 4 ? [j.replace(/^[aeo]/, ''), j.replace(/[aeo]$/, '')] : [])]);
  };

  window.QF_PALAVRAO = texto => {
    const t = limpo(texto).replace(PASSA, ' ');
    const partes = t.split(/[^a-z0-9@$!]+/).filter(Boolean);
    return [
      ...partes, ...soltas(partes),
      ...t.split(/[^a-z0-9]+/),                               // "bora!palavra"
      ...t.split(/\s+/).map(p => p.replace(/[^a-z0-9]/g, '')), // "pala-vra", "pala.vra"
    ].some(feia);
  };
}
