import { auth, db } from './firebase-init.js';
import {
  onAuthStateChanged,
  updateProfile,
  verifyBeforeUpdateEmail,
  updatePassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { gerarDocIdUsuario, obterOuMigrarUsuarioRef } from './user-service.js';

const alerta = document.getElementById('alerta-perfil');

function mostrarMensagem(texto, tipo = 'sucesso') {
  alerta.textContent = texto;
  alerta.className = `alerta alerta-${tipo}`;
  alerta.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function reautenticarUsuario(user, senhaAtual) {
  const usaGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  if (usaGoogle && !senhaAtual) {
    const provider = new GoogleAuthProvider();
    await reauthenticateWithPopup(user, provider);
  } else {
    if (!senhaAtual) throw new Error('Informe sua senha atual para confirmar.');
    const credencial = EmailAuthProvider.credential(user.email, senhaAtual);
    await reauthenticateWithCredential(user, credencial);
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'index.html';
    return;
  }

  let userRef = await obterOuMigrarUsuarioRef(user);
  const snap = await getDoc(userRef);
  const dados = snap.exists() ? snap.data() : {};

  document.getElementById('email-atual-texto').textContent = `E-mail atual: ${user.email}`;
  document.getElementById('perfil-nome').value = dados.displayName || user.displayName || '';
  document.getElementById('perfil-telefone').value = dados.telefone || '';
  document.getElementById('perfil-meta').value = dados.metaMensal || '';

  // Se entrou apenas com Google (sem senha cadastrada), oculta troca de senha
  const temSenha = user.providerData.some((p) => p.providerId === 'password');
  if (!temSenha) {
    document.getElementById('secao-senha').hidden = true;
  }

  // 1. Salvar Nome, Telefone e Meta (atualizando o ID legível se o nome mudar)
  document.getElementById('form-dados-pessoais').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const novoNome = document.getElementById('perfil-nome').value.trim();
      const telefone = document.getElementById('perfil-telefone').value.trim();
      const metaMensal = parseFloat(document.getElementById('perfil-meta').value) || 0;

      await updateProfile(user, { displayName: novoNome });

      const novoDocId = gerarDocIdUsuario(novoNome, user.uid);
      if (novoDocId !== userRef.id) {
        const snapAtual = await getDoc(userRef);
        const novaRef = doc(db, 'users', novoDocId);
        await setDoc(novaRef, {
          ...snapAtual.data(),
          displayName: novoNome,
          telefone,
          metaMensal,
          updatedAt: serverTimestamp()
        });
        await deleteDoc(userRef);
        userRef = novaRef;
        sessionStorage.setItem(`docId_${user.uid}`, novoDocId);
      } else {
        await updateDoc(userRef, {
          displayName: novoNome,
          telefone,
          metaMensal,
          updatedAt: serverTimestamp()
        });
      }

      mostrarMensagem('Dados atualizados com sucesso!');
    } catch (err) {
      mostrarMensagem(`Erro ao atualizar dados: ${err.message}`, 'erro');
    }
  });

  // 2. Alterar E-mail com link de confirmação do Google/Firebase
  document.getElementById('form-alterar-email').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const novoEmail = document.getElementById('novo-email').value.trim();
      const senhaAtual = document.getElementById('senha-confirmar-email').value;

      await reautenticarUsuario(user, senhaAtual);
      await verifyBeforeUpdateEmail(user, novoEmail);
      await updateDoc(userRef, { emailPendente: novoEmail });

      e.target.reset();
      mostrarMensagem(
        `Link de confirmação enviado para ${novoEmail}. Acesse seu e-mail e clique no link para concluir.`
      );
    } catch (err) {
      mostrarMensagem(`Erro ao alterar e-mail: ${err.message}`, 'erro');
    }
  });

  // 3. Alterar Senha
  document.getElementById('form-alterar-senha').addEventListener('submit', async (e) => {
    e.preventDefault();
    const senhaAtual = document.getElementById('senha-atual').value;
    const novaSenha = document.getElementById('nova-senha').value;
    const confirmar = document.getElementById('confirmar-nova-senha').value;

    if (novaSenha !== confirmar) {
      mostrarMensagem('A nova senha e a confirmação não coincidem.', 'erro');
      return;
    }

    try {
      await reautenticarUsuario(user, senhaAtual);
      await updatePassword(user, novaSenha);

      e.target.reset();
      mostrarMensagem('Senha alterada com sucesso!');
    } catch (err) {
      mostrarMensagem(`Erro ao alterar senha: ${err.message}`, 'erro');
    }
  });

  // 4. Excluir Conta
  document.getElementById('form-excluir-conta').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!confirm('Tem certeza absoluta? Todos os seus dados serão apagados.')) return;

    try {
      const senhaAtual = document.getElementById('senha-excluir').value;
      await reautenticarUsuario(user, senhaAtual);
      await deleteDoc(userRef);
      await deleteUser(user);

      sessionStorage.clear();
      window.location.href = 'index.html';
    } catch (err) {
      mostrarMensagem(`Erro ao excluir conta: ${err.message}`, 'erro');
    }
  });

  // Sair
  document.getElementById('btn-sair')?.addEventListener('click', async () => {
    sessionStorage.clear();
    await signOut(auth);
    window.location.href = 'index.html';
  });
});
