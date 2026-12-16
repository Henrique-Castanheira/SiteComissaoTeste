import { auth } from './firebase-init.js';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { obterOuMigrarUsuarioRef } from './user-service.js';

const formLogin = document.getElementById('form-login');
const inputEmail = document.getElementById('email');
const inputSenha = document.getElementById('senha');
const msgErro = document.getElementById('login-erro');
const btnEsqueci = document.getElementById('btn-esqueci-senha');
const btnGoogle = document.getElementById('btn-login-google');

function exibirAviso(texto, isErro = true) {
  if (!msgErro) {
    alert(texto);
    return;
  }
  msgErro.textContent = texto;
  msgErro.style.color = isErro ? '#d93025' : '#188038';
  msgErro.hidden = false;
}

if (formLogin) {
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const cred = await signInWithEmailAndPassword(auth, inputEmail.value.trim(), inputSenha.value);
      await obterOuMigrarUsuarioRef(cred.user);
      window.location.href = 'home.html';
    } catch (err) {
      exibirAviso('E-mail ou senha inválidos. Verifique os dados e tente novamente.');
    }
  });
}

if (btnEsqueci) {
  btnEsqueci.addEventListener('click', async () => {
    const email = inputEmail?.value.trim();
    if (!email) {
      exibirAviso('Digite seu e-mail no campo acima antes de clicar em "Esqueci minha senha".');
      inputEmail?.focus();
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      exibirAviso('E-mail de redefinição enviado! Verifique sua caixa de entrada e spam.', false);
    } catch (err) {
      exibirAviso(`Não foi possível enviar o e-mail: ${err.message}`);
    }
  });
}

if (btnGoogle) {
  btnGoogle.addEventListener('click', async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await obterOuMigrarUsuarioRef(result.user);
      window.location.href = 'home.html';
    } catch (err) {
      exibirAviso(`Erro ao entrar com Google: ${err.message}`);
    }
  });
}
