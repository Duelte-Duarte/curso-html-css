import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, setPersistence, inMemoryPersistence, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, collection } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

// Esta tela não protege nada sozinha: quem decide o que cada conta pode fazer são as regras do Firestore.
const $ = (s) => document.querySelector(s);
const criar = (tag, props) => Object.assign(document.createElement(tag), props);
// Nome próprio: o login do professor não se mistura com o da Área do aluno.
const app = initializeApp(firebaseConfig, 'professor');
const auth = getAuth(app);
const db = getFirestore(app);
// Segunda conexão: cria a conta do aluno sem tirar o professor da sessão dele.
const cadastro = getAuth(initializeApp(firebaseConfig, 'cadastro'));

async function criarConta(email, senha) {
  await setPersistence(cadastro, inMemoryPersistence);
  try {
    await createUserWithEmailAndPassword(cadastro, email, senha);
    await signOut(cadastro);
    return true;
  } catch (erro) {
    if (erro.code === 'auth/email-already-in-use') return false;
    throw erro;
  }
}
const avisar = (texto) => { $('#retorno').textContent = texto; };

async function listar() {
  const consulta = await getDocs(collection(db, 'alunos'));
  if (!auth.currentUser) return;
  const alunos = consulta.docs.filter((d) => d.id.includes('@')).map((d) => ({ email: d.id, ...d.data() }))
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
  $('#total').textContent = `(${alunos.length})`;
  $('#alunos').replaceChildren(...(alunos.length ? alunos.map((a) => {
    const n = Math.min(12, (a.feitas || []).length), ativo = a.liberado === true;
    const li = criar('li'), dados = criar('div'), barra = criar('progress', { max: 12, value: n });
    barra.setAttribute('aria-label', `Progresso de ${a.nome}`);
    dados.append(
      criar('strong', { textContent: a.nome || '(sem nome)' }),
      criar('small', { textContent: a.email }),
      barra,
      criar('small', { textContent: `${n} de 12 aulas · ${ativo ? 'liberado' : 'BLOQUEADO'}` })
    );
    const botao = criar('button', { type: 'button', className: 'btn vazio', textContent: ativo ? 'Bloquear' : 'Desbloquear' });
    botao.onclick = async () => {
      if (ativo && !confirm(`Bloquear o acesso de ${a.nome || a.email}?`)) return;
      botao.disabled = true;
      try {
        await updateDoc(doc(db, 'alunos', a.email), { liberado: !ativo });
        avisar(`${a.nome || a.email}: ${ativo ? 'bloqueado' : 'liberado'}.`);
        await listar();
      } catch (erro) { console.error(erro); avisar('Não foi possível salvar.'); botao.disabled = false; }
    };
    li.append(dados, botao);
    return li;
  }) : [criar('li', { textContent: 'Nenhum aluno liberado ainda.' })]));
}

onAuthStateChanged(auth, async (usuario) => {
  $('#painel').hidden = true;
  $('#login').hidden = false;
  $('#trocar').hidden = !usuario;
  $('#botaoEntrar').disabled = false;
  $('#alunos').replaceChildren();
  if (!usuario) { $('#aviso').textContent = ''; return; }
  $('#aviso').textContent = 'Verificando…';
  try {
    const registro = await getDoc(doc(db, 'admins', usuario.uid));
    if (auth.currentUser !== usuario) return;
    if (!registro.exists()) {
      $('#aviso').textContent = `Esta conta não é de administrador. Para liberar, crie no Firestore o documento admins/${usuario.uid}`;
      return;
    }
    await listar();
    if (auth.currentUser !== usuario) return;
    $('#senha').value = '';
    $('#login').hidden = true;
    $('#painel').hidden = false;
  } catch (erro) {
    console.error(erro);
    if (auth.currentUser !== usuario) return;
    $('#aviso').textContent = 'Não foi possível abrir o painel. Confira se as regras novas foram publicadas.';
  }
});

$('#entrar').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#aviso').textContent = 'Entrando…';
  try { await signInWithEmailAndPassword(auth, $('#email').value.trim(), $('#senha').value); }
  catch { $('#aviso').textContent = 'E-mail ou senha incorretos, ou sem conexão.'; }
});
$('#sair').addEventListener('click', () => { avisar(''); signOut(auth); });
$('#trocar').addEventListener('click', () => signOut(auth));

$('#novo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = $('#nomeAluno').value.trim(), email = $('#emailAluno').value.trim().toLowerCase(), botao = e.target.querySelector('button');
  const senha = $('#senhaAluno').value;
  if (!nome) return avisar('Digite o nome do aluno.');
  if (senha.length < 8) return avisar('A senha precisa de pelo menos 8 caracteres.');
  botao.disabled = true;
  try {
    const nova = await criarConta(email, senha);
    // merge: liberar de novo não apaga o progresso
    await setDoc(doc(db, 'alunos', email), { nome, liberado: true }, { merge: true });
    e.target.reset();
    avisar(nova ? `${nome} liberado. Envie ao aluno o e-mail ${email} e a senha que você digitou.`
      : `${nome} liberado. Este e-mail já tinha conta, então a senha antiga continua: se precisar, o aluno usa "Recuperar minha senha".`);
    await listar();
  } catch (erro) { console.error(erro); avisar('Não foi possível liberar. Tente novamente.'); }
  botao.disabled = false;
});
