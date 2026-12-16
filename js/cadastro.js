import { auth, db } from './firebase-init.js';
import {
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { gerarDocIdUsuario } from './user-service.js';

const form = document.querySelector('form');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Captura os inputs independentemente do ID exato no HTML
    const inputs = form.querySelectorAll('input');
    const nome = (document.getElementById('nome') || document.getElementById('name') || inputs[0])?.value.trim();
    const telefoneRaw = (document.getElementById('telefone') || document.getElementById('phone') || inputs[1])?.value.trim();
    const senha = (document.getElementById('senha') || document.getElementById('password') || inputs[2])?.value;
    const confirmarSenha = (document.getElementById('confirmar-senha') || document.getElementById('confirmPassword') || inputs[3])?.value;

    if (!nome || !telefoneRaw || !senha) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }

    if (confirmarSenha !== undefined && senha !== confirmarSenha) {
      alert('As senhas não coincidem.');
      return;
    }

    // Normaliza telefone e gera e-mail de autenticação se não for um e-mail real
    const apenasDigitos = telefoneRaw.replace(/\D/g, '');
    const emailAuth = telefoneRaw.includes('@')
      ? telefoneRaw
      : `${apenasDigitos}@terrafibra.local`;

    try {
      const cred = await createUserWithEmailAndPassword(auth, emailAuth, senha);
      await updateProfile(cred.user, { displayName: nome });

      const docId = gerarDocIdUsuario(nome, cred.user.uid);
      await setDoc(doc(db, 'users', docId), {
        uid: cred.user.uid,
        displayName: nome,
        telefone: apenasDigitos,
        email: emailAuth,
        metaMensal: 0,
        role: 'vendedor',
        createdAt: serverTimestamp()
      });

      sessionStorage.setItem(`docId_${cred.user.uid}`, docId);
      window.location.href = 'home.html';
    } catch (err) {
      console.error('Erro no cadastro:', err);
      alert(`Não foi possível criar a conta: ${err.message}`);
    }
  });
}
