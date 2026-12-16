import { db } from './firebase-init.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

export function gerarDocIdUsuario(nome, uid) {
  const slug = (nome || 'vendedor')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const sufixo = uid.slice(0, 6);
  return `${slug || 'vendedor'}_${sufixo}`;
}

export async function obterOuMigrarUsuarioRef(user) {
  const cacheKey = `docId_${user.uid}`;
  const cachedId = sessionStorage.getItem(cacheKey);
  if (cachedId) {
    return doc(db, 'users', cachedId);
  }

  // 1. Procura documento já no novo formato (com campo uid interno)
  const q = query(collection(db, 'users'), where('uid', '==', user.uid), limit(1));
  const snap = await getDocs(q);

  if (!snap.empty) {
    const refExistente = snap.docs[0].ref;
    sessionStorage.setItem(cacheKey, refExistente.id);
    return refExistente;
  }

  // 2. Verifica se existe documento antigo cujo ID era o próprio UID puro
  const refAntiga = doc(db, 'users', user.uid);
  const snapAntigo = await getDoc(refAntiga);

  const nomeBase = (snapAntigo.exists() && snapAntigo.data().displayName)
    ? snapAntigo.data().displayName
    : (user.displayName || user.email.split('@')[0]);

  const novoDocId = gerarDocIdUsuario(nomeBase, user.uid);
  const novaRef = doc(db, 'users', novoDocId);

  if (snapAntigo.exists()) {
    const dadosAntigos = snapAntigo.data();
    await setDoc(novaRef, {
      ...dadosAntigos,
      uid: user.uid,
      displayName: nomeBase,
      email: dadosAntigos.email || user.email,
      role: dadosAntigos.role || 'vendedor',
      migratedAt: serverTimestamp()
    });
    await deleteDoc(refAntiga);
  } else {
    await setDoc(novaRef, {
      uid: user.uid,
      displayName: nomeBase,
      email: user.email,
      telefone: '',
      metaMensal: 0,
      role: 'vendedor',
      createdAt: serverTimestamp()
    });
  }

  sessionStorage.setItem(cacheKey, novoDocId);
  return novaRef;
}
