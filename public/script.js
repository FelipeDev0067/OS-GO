let emailLogado = "";

document.getElementById("formCadastro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("cadEmail").value;
  const senha = document.getElementById("cadSenha").value;

  const resposta = await fetch("http://localhost:3000/cadastro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha })
  });

  const json = await resposta.json();
  mostrarMensagem(json.mensagem, json.sucesso);
});

document.getElementById("formLogin").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const senha = document.getElementById("loginSenha").value;

  const resposta = await fetch("http://localhost:3000/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha })
  });

  const json = await resposta.json();
  if (json.sucesso) {
    emailLogado = email;
    document.getElementById("areaServico").style.display = "block";
  }
  mostrarMensagem(json.mensagem, json.sucesso);
});

document.getElementById("formServico").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nome = document.getElementById("nome").value;
  const numero = document.getElementById("numero").value;
  const modelo = document.getElementById("modelo").value;
  const observacao = document.getElementById("observacao").value;

  const resposta = await fetch("http://localhost:3000/servico", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: emailLogado,
      nome,
      numero,
      modelo,
      observacao
    })
  });

  const json = await resposta.json();
  mostrarMensagem(json.mensagem, json.sucesso);
});

function mostrarMensagem(msg, sucesso) {
  const div = document.getElementById("mensagem");
  div.innerText = msg;
  div.className = `mt-4 text-center alert ${sucesso ? "alert-success" : "alert-danger"}`;
}
