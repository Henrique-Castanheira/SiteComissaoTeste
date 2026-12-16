import { cadastrar } from "./auth.js";
import { mostrarMensagem, limparMensagem, erroDeCampo, limparErrosDeCampo, definirCarregando } from "./ui.js";

const form = document.getElementById("form-cadastro");
const btn = document.getElementById("btn-cadastrar");
const CAMPOS = ["nome", "telefone", "senha", "confirmacao"];

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  limparMensagem();
  limparErrosDeCampo(CAMPOS);

  const nome = document.getElementById("nome").value.trim();
  const telefone = document.getElementById("telefone").value;
  const senha = document.getElementById("senha").value;
  const confirmacao = document.getElementById("confirmacao").value;

  let invalido = false;
  if (nome.length < 2) { erroDeCampo("nome", "Informe seu nome (mínimo 2 letras)."); invalido = true; }
  if (!telefone.trim()) { erroDeCampo("telefone", "Informe o telefone."); invalido = true; }
  if (senha.length < 8) { erroDeCampo("senha", "A senha precisa ter no mínimo 8 caracteres."); invalido = true; }
  if (senha !== confirmacao) { erroDeCampo("confirmacao", "As senhas não coincidem."); invalido = true; }
  if (invalido) return;

  definirCarregando(btn, true);
  try {
    await cadastrar(nome, telefone, senha);
    window.location.href = "home.html";
  } catch (err) {
    mostrarMensagem("erro", err.message);
    definirCarregando(btn, false);
  }
});
