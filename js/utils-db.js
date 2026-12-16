export function gerarDocIdUsuario(nome, uid) {
  const slugNome = (nome || 'usuario')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')     // troca espaços/símbolos por hífen
    .replace(/^-+|-+$/g, '');

  const sufixoUid = uid.slice(0, 6);
  return `${slugNome}_${sufixoUid}`;
}
