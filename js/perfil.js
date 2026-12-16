import {
  onAuthStateChanged, updateProfile, verifyBeforeUpdateEmail, updatePassword,
  EmailAuthProvider, reauthenticateWithCredential, deleteUser, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth } from "./firebase-init.js";
import { obterRefUsuario, limparCacheUsuario } from "./user-service.js";

const alerta = document.getElementById("alerta-perfil");

function mostrarMensagem(texto, tipo = "sucesso") {
  alerta.textContent = texto;
  alerta.className = `alerta ${tipo}`; // "sucesso" | "erro"
  alerta.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function traduzirErro(err) {
  switch (err && err.code) {
    case "auth/wrong-password":
    case "auth/invalid-credential": return "Senha atual incorreta.";
    case "auth/too-many-requests": return "Muitas tentativas. Aguarde alguns minutos.";
    case "auth/requires-recent-login": return "Por segurança, saia e entre novamente antes de repetir esta ação.";
    case "auth/email-already-in-use": return "Este e-mail já está em uso por outra conta.";
    case "auth/invalid-email": return "E-mail inválido.";
    case "auth/weak-password": return "Senha muito fraca.";
    case "auth/network-request-failed": return "Falha de conexão. Verifique sua internet.";
    case "permission-denied": return "Sem permissão no Firestore. Confira se as regras (firestore.rules) foram publicadas.";
    default: return (err && err.message) || "Erro inesperado.";
  }
}

/** Reautenticação obrigatória antes de ações sensíveis (e-mail, senha, exclusão). */
async function reautenticar(user, senhaAtual) {
  if (!senhaAtual) throw new Error("Informe sua senha atual para confirmar.");
  const credencial = EmailAuthProvider.credential(user.email, senhaAtual);
  await reauthenticateWithCredential(user, credencial);
}

let iniciado = false;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  if (iniciado) return; // registra os formulários uma única vez
  iniciado = true;

  let ref;
  try {
    ref = await obterRefUsuario(user);
    const dados = (await getDoc(ref)).data() || {};
    document.getElementById("id-documento").textContent = `Identificador da conta: ${ref.id}`;
    document.getElementById("perfil-nome").value = dados.displayName || user.displayName || "";
    document.getElementById("perfil-telefone").value = dados.phoneNumber || "";
    document.getElementById("perfil-meta").value = dados.metaMensal || "";
  } catch (err) {
    mostrarMensagem(`Não foi possível carregar o perfil: ${traduzirErro(err)}`, "erro");
  }
  document.getElementById("email-atual-texto").textContent = `E-mail de acesso atual: ${user.email}`;
  document.body.classList.add("autenticado");

  // 1. Nome (Auth + Firestore), telefone de contato e meta mensal
  document.getElementById("form-dados-pessoais").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const nome = document.getElementById("perfil-nome").value.trim();
      const telefone = document.getElementById("perfil-telefone").value.trim();
      const meta = parseFloat(document.getElementById("perfil-meta").value) || 0;
      if (nome.length < 2) throw new Error("Informe o nome (mínimo 2 letras).");
      if (telefone.length > 20) throw new Error("Telefone muito longo.");
      if (meta < 0) throw new Error("A meta não pode ser negativa.");

      await updateProfile(user, { displayName: nome });
      await updateDoc(ref, { displayName: nome, phoneNumber: telefone, metaMensal: meta, updatedAt: serverTimestamp() });
      mostrarMensagem("Dados atualizados com sucesso!");
    } catch (err) {
      mostrarMensagem(`Erro ao atualizar dados: ${traduzirErro(err)}`, "erro");
    }
  });

  // 2. Alterar e-mail (link de confirmação enviado ao NOVO e-mail)
  document.getElementById("form-alterar-email").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const novoEmail = document.getElementById("novo-email").value.trim();
      await reautenticar(user, document.getElementById("senha-confirmar-email").value);
      await verifyBeforeUpdateEmail(user, novoEmail);
      await updateDoc(ref, { emailPendente: novoEmail, updatedAt: serverTimestamp() });
      e.target.reset();
      mostrarMensagem(`Link de confirmação enviado para ${novoEmail}. Abra o e-mail e clique no link para concluir.`);
    } catch (err) {
      mostrarMensagem(`Erro ao alterar e-mail: ${traduzirErro(err)}`, "erro");
    }
  });

  // 3. Alterar senha
  document.getElementById("form-alterar-senha").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nova = document.getElementById("nova-senha").value;
    if (nova.length < 8) return mostrarMensagem("A nova senha precisa ter no mínimo 8 caracteres.", "erro");
    if (nova !== document.getElementById("confirmar-nova-senha").value) {
      return mostrarMensagem("A nova senha e a confirmação não coincidem.", "erro");
    }
    try {
      await reautenticar(user, document.getElementById("senha-atual").value);
      await updatePassword(user, nova);
      e.target.reset();
      mostrarMensagem("Senha alterada com sucesso!");
    } catch (err) {
      mostrarMensagem(`Erro ao alterar senha: ${traduzirErro(err)}`, "erro");
    }
  });

  // 4. Excluir conta
  document.getElementById("form-excluir-conta").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!confirm("Tem certeza absoluta? Todos os seus dados serão apagados.")) return;
    try {
      await reautenticar(user, document.getElementById("senha-excluir").value);
      await deleteDoc(ref);
      await deleteUser(user);
      limparCacheUsuario();
      window.location.href = "index.html";
    } catch (err) {
      mostrarMensagem(`Erro ao excluir conta: ${traduzirErro(err)}`, "erro");
    }
  });

  document.getElementById("btn-sair").addEventListener("click", async () => {
    limparCacheUsuario();
    await signOut(auth);
    window.location.href = "index.html";
  });
});
