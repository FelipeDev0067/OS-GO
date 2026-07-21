const express = require('express');
const cors = require('cors');
const { randomUUID } = require('crypto');
const path = require('path');
const supabase = require('./supabase');

const app = express();
const PORT = process.env.PORT || 5500;
const HOST = process.env.HOST || '127.0.0.1';

const STATUS_PARA_BANCO = {
  aguardando_aprovacao: 'Aberta',
  em_andamento: 'Em andamento',
  concluida: 'Pronta',
  retirada: 'Entregue'
};
const STATUS_PARA_TELA = Object.fromEntries(Object.entries(STATUS_PARA_BANCO).map(([tela, banco]) => [banco, tela]));

app.use(cors());
app.use(express.json());

function normalizarEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function gerarId() {
  return randomUUID();
}

function normalizarOrdem(ordem) {
  const cliente = ordem.clientes || {};
  return {
    id: ordem.id,
    numero_os: ordem.numero_os,
    nome: cliente.nome,
    numero: cliente.telefone,
    modelo: ordem.modelo,
    observacao: ordem.observacao || ordem.defeito_informado,
    data: ordem.data_abertura,
    status: STATUS_PARA_TELA[ordem.status] || 'aguardando_aprovacao'
  };
}

async function getUsuarioByEmail(email) {
  const { data, error } = await supabase.from('usuarios').select('*').eq('email', email).maybeSingle();
  if (error) throw error;
  return data;
}

async function getClienteByTelefone(telefone) {
  const { data, error } = await supabase.from('clientes').select('*').eq('telefone', telefone).maybeSingle();
  if (error) throw error;
  return data;
}

app.post('/cadastro', async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);
    const { senha } = req.body;
    if (!email || !senha) return res.status(400).json({ sucesso: false, mensagem: 'E-mail e senha são obrigatórios.' });
    if (await getUsuarioByEmail(email)) return res.status(400).json({ sucesso: false, mensagem: 'Usuário já existe.' });

    const { error } = await supabase.from('usuarios').insert({ usuario: email, email, senha });
    if (error) throw error;
    res.json({ sucesso: true, mensagem: 'Usuário cadastrado com sucesso!' });
  } catch (err) {
    console.error('Erro no cadastro:', err.message);
    res.status(500).json({ sucesso: false, mensagem: 'Erro interno.' });
  }
});

app.post('/login', async (req, res) => {
  try {
    const usuario = await getUsuarioByEmail(normalizarEmail(req.body.email));
    if (usuario && usuario.senha === req.body.senha) return res.json({ sucesso: true, mensagem: 'Login efetuado com sucesso!' });
    res.status(401).json({ sucesso: false, mensagem: 'Credenciais inválidas.' });
  } catch (err) {
    console.error('Erro no login:', err.message);
    res.status(500).json({ sucesso: false, mensagem: 'Erro interno.' });
  }
});

app.post('/registrar-servico', async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);
    const { nome, numero, modelo, observacao, tipoEquipamento, marca, numeroSerie } = req.body;
    if (!email || !nome || !numero || !modelo || !observacao) return res.status(400).json({ sucesso: false, mensagem: 'Preencha todos os campos obrigatórios.' });
    const usuario = await getUsuarioByEmail(email);
    if (!usuario) return res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' });

    let cliente = await getClienteByTelefone(numero);
    if (cliente) {
      const { data, error } = await supabase.from('clientes').update({ nome, updated_at: new Date().toISOString() }).eq('id', cliente.id).select().single();
      if (error) throw error;
      cliente = data;
    } else {
      const { data, error } = await supabase.from('clientes').insert({ id: gerarId(), nome, telefone: numero }).select().single();
      if (error) throw error;
      cliente = data;
    }

    const { data: ordem, error } = await supabase
      .from('ordens_servico')
      .insert({
        id: gerarId(),
        cliente_id: cliente.id,
        usuario_id: usuario.id,
        tipo_equipamento: tipoEquipamento || 'Não informado',
        marca: marca || 'Não informada',
        modelo,
        numero_serie: numeroSerie || null,
        defeito_informado: observacao,
        observacao,
        status: 'Aberta',
        data_abertura: new Date().toISOString().slice(0, 10)
      })
      .select('*, clientes(nome, telefone)')
      .single();
    if (error) throw error;
    res.json({ sucesso: true, mensagem: 'Serviço registrado com sucesso!', servico: normalizarOrdem(ordem) });
  } catch (err) {
    console.error('Erro ao registrar serviço:', err.message);
    res.status(500).json({ sucesso: false, mensagem: 'Erro interno.' });
  }
});

app.post('/obter-servicos', async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);
    const usuario = await getUsuarioByEmail(email);
    if (!usuario) return res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' });
    const { data, error } = await supabase
      .from('ordens_servico')
      .select('*, clientes(nome, telefone)')
      .eq('usuario_id', usuario.id)
      .is('deleted_at', null)
      .order('data_abertura', { ascending: false });
    if (error) throw error;
    res.json({ sucesso: true, servicos: data.map(normalizarOrdem) });
  } catch (err) {
    console.error('Erro ao obter serviços:', err.message);
    res.status(500).json({ sucesso: false, mensagem: 'Erro interno.' });
  }
});

app.patch('/servicos/:id/status', async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);
    const statusBanco = STATUS_PARA_BANCO[req.body.status];
    if (!statusBanco) return res.status(400).json({ sucesso: false, mensagem: 'Status inválido.' });
    const usuario = await getUsuarioByEmail(email);
    if (!usuario) return res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' });
    const { data, error } = await supabase
      .from('ordens_servico')
      .update({ status: statusBanco, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('usuario_id', usuario.id)
      .select('*, clientes(nome, telefone)')
      .single();
    if (error) throw error;
    res.json({ sucesso: true, mensagem: 'Status atualizado com sucesso.', servico: normalizarOrdem(data) });
  } catch (err) {
    console.error('Erro ao atualizar status:', err.message);
    res.status(500).json({ sucesso: false, mensagem: 'Erro interno.' });
  }
});

app.use(express.static(path.join(__dirname, 'frontend')));
app.use(express.static(path.join(__dirname, 'public')));
// A Vercel importa o app como uma fun\u00e7\u00e3o serverless. Localmente, o servidor
// continua iniciando normalmente com `npm start`.
if (require.main === module) {
  app.listen(PORT, HOST, () => console.log(`Servidor rodando em http://${HOST}:${PORT}`));
}

module.exports = app;
