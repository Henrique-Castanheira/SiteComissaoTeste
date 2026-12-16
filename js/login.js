import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { auth } from "./firebase-init.js";
import { entrar } from "./auth.js";
import { mostrarMensagem, limparMensagem, erroDeCampo, limparErrosDeCampo, definirCarregando } from "./ui.js";

const form = document.getElementById("form-login");
const btn = document.getElementById("btn-entrar");

// Já logado? Vai direto para a home.
onAuthStateChanged(auth, (user) => {
  if (user) window.location.href = "home.html";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  limparMensagem();
  limparErrosDeCampo(["telefone", "senha"]);

  const telefone = document.getElementById("telefone").value;
  const senha = document.getElementById("senha").value;

  let invalido = false;
  if (!telefone.trim()) { erroDeCampo("telefone", "Informe o telefone."); invalido = true; }
  if (!senha) { erroDeCampo("senha", "Informe a senha."); invalido = true; }
  if (invalido) return;

  definirCarregando(btn, true);
  try {
    await entrar(telefone, senha);
    window.location.href = "home.html";
  } catch (err) {
    mostrarMensagem("erro", err.message);
    definirCarregando(btn, false);
  }
});
