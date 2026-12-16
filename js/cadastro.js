import { auth, db } from './firebase-init.js';
import {
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { gerarDocIdUsuario } from './user-service.js';

const formCadastro = document.getElementById('form-cadastro');

if (formCadastro) {
  formCadastro.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const telefone = document.getElementById('telefone')?.value.trim() || '';
    const senha = document.getElementById('senha').value;

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      await updateProfile(cred.user, { displayName: nome });

      const docId = gerarDocIdUsuario(nome, cred.user.uid);
      await setDoc(doc(db, 'users', docId), {
        uid: cred.user.uid,
        displayName: nome,
        email,
        telefone,
        metaMensal: 0,
        role: 'vendedor',
        createdAt: serverTimestamp()
      });

      sessionStorage.setItem(`docId_${cred.user.uid}`, docId);
      window.location.href = 'home.html';
    } catch (err) {
      alert(`Erro ao cadastrar: ${err.message}`);
    }
  });
}
