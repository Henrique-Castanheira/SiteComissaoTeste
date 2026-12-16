/**
 * Leitura/gravação do último cálculo em users/{id-legivel}.lastCalculation.
 */
import { getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth } from "./firebase-init.js";
import { obterRefUsuario } from "./user-service.js";

/** Salva o cálculo (substitui o anterior). Devolve a data local aproximada da gravação. */
export async function salvarUltimoCalculo(uid, calculo) {
  const user = auth.currentUser;
  if (!user || user.uid !== uid) throw new Error("Usuário não autenticado.");
  const ref = await obterRefUsuario(user);
  await updateDoc(ref, { lastCalculation: { ...calculo, calculatedAt: serverTimestamp() } });
  return new Date();
}

export async function carregarUltimoCalculo() {
  const user = auth.currentUser;
  if (!user) return null;
  const snap = await getDoc(await obterRefUsuario(user));
  return snap.exists() ? snap.data().lastCalculation || null : null;
}
