/**
 * Leitura/gravação do último cálculo em users/{uid}.lastCalculation.
 * Usa SEMPRE o documento users/{uid} (é o que as regras do Firestore permitem).
 */
import { doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db } from "./firebase-init.js";

/** Salva o cálculo (substitui o anterior). Devolve a data local aproximada da gravação. */
export async function salvarUltimoCalculo(uid, calculo) {
  if (!uid) throw new Error("Usuário não autenticado.");
  await updateDoc(doc(db, "users", uid), {
    lastCalculation: { ...calculo, calculatedAt: serverTimestamp() }
  });
  return new Date();
}

export async function carregarUltimoCalculo(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data().lastCalculation || null : null;
}
