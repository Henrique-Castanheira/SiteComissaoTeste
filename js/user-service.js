/**
 * Acesso ao documento do usuário.
 *
 * O ID do documento é LEGÍVEL: "nome-do-usuario_217VTN" (nome sem acentos + 6 primeiros
 * caracteres do UID do Firebase Auth). O vínculo real com a conta é o campo `uid`
 * dentro do documento (as regras do Firestore conferem esse campo).
 *
 * Documentos antigos (ID = UID puro, sem campo `uid`) são migrados automaticamente
 * para o novo formato no primeiro acesso do dono.
 */
import {
  collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, limit
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db } from "./firebase-init.js";

export function gerarDocIdUsuario(nome, uid) {
  const slug = (nome || "usuario")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
  return `${slug || "usuario"}_${uid.slice(0, 6)}`;
}

/** Devolve a referência (DocumentReference) do documento do usuário logado, migrando se preciso. */
export async function obterRefUsuario(user) {
  const cacheKey = `docId_${user.uid}`;
  try {
    const emCache = sessionStorage.getItem(cacheKey);
    if (emCache) return doc(db, "users", emCache);
  } catch { /* sessionStorage indisponível: segue sem cache */ }

  // 1. Formato novo: documento com campo uid == uid da conta
  const achados = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid), limit(1)));
  if (!achados.empty) return guardar(cacheKey, achados.docs[0].ref);

  // 2. Formato antigo: ID == UID puro. Copia para o ID legível e apaga o antigo.
  const refAntiga = doc(db, "users", user.uid);
  const antigo = await getDoc(refAntiga);
  if (antigo.exists()) {
    const dados = antigo.data();
    const nome = dados.displayName || user.displayName || "usuario";
    const novaRef = doc(db, "users", gerarDocIdUsuario(nome, user.uid));
    await setDoc(novaRef, { ...dados, uid: user.uid });
    await deleteDoc(refAntiga);
    return guardar(cacheKey, novaRef);
  }

  throw Object.assign(new Error("Perfil do usuário não encontrado."), { code: "not-found" });
}

function guardar(chave, ref) {
  try { sessionStorage.setItem(chave, ref.id); } catch { /* ignora */ }
  return ref;
}

export function limparCacheUsuario() {
  try { sessionStorage.clear(); } catch { /* ignora */ }
}
