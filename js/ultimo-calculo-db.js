import { auth } from './firebase-init.js';
import { getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { obterOuMigrarUsuarioRef } from './user-service.js';

export async function salvarUltimoCalculoDB(dadosCalculo) {
  const user = auth.currentUser;
  if (!user) return;

  const userRef = await obterOuMigrarUsuarioRef(user);
  await updateDoc(userRef, {
    lastCalculation: {
      ...dadosCalculo,
      calculatedAt: serverTimestamp()
    }
  });
}

export async function carregarUltimoCalculoDB() {
  const user = auth.currentUser;
  if (!user) return null;

  const userRef = await obterOuMigrarUsuarioRef(user);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return null;

  return snap.data().lastCalculation || null;
}
