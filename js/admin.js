import { db } from './firebase-init.js';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { gerarDocIdUsuario } from './user-service.js';

export async function migrarTodosUsuariosParaIdLegivel() {
  const snap = await getDocs(collection(db, 'users'));
  let migrados = 0;

  for (const documento of snap.docs) {
    // Se o ID já contém "_", já está no formato nome_uid
    if (documento.id.includes('_')) continue;

    const dados = documento.data();
    const uidOriginal = dados.uid || documento.id;
    const nome = dados.displayName || 'vendedor';
    const novoId = gerarDocIdUsuario(nome, uidOriginal);

    await setDoc(doc(db, 'users', novoId), {
      ...dados,
      uid: uidOriginal,
      displayName: nome,
      migratedAt: serverTimestamp()
    });

    await deleteDoc(documento.ref);
    migrados++;
  }

  alert(`Migração concluída! ${migrados} registro(s) atualizado(s).`);
}
