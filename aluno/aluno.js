import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, getDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const criar = (tag, props) => Object.assign(document.createElement(tag), props);
const AULAS = ['Como a web funciona', 'Estrutura do HTML', 'Tags principais', 'Listas, links e imagens', 'Semântica e formulários', 'Introdução ao CSS3', 'Cores, textos e fontes', 'Box Model', 'Display e position', 'Flexbox e Grid', 'Responsividade', 'Projeto final'];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = 'pt-BR';

let feitas = new Set(), videos = {}, atual = 0, videoMostrado = null, sessao = 0;
const primeiraPendente = () => Math.max(0, AULAS.findIndex((_, i) => !feitas.has(i)));

// Aceita links comuns do YouTube (watch, youtu.be, embed, shorts, live).
const idYoutube = (url) => String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1];

function mostrarVideo() {
  const id = idYoutube(videos[atual + 1]), chave = atual + ':' + (id || '');
  if (chave === videoMostrado) return; // não recarrega o vídeo ao marcar a aula
  videoMostrado = chave;
  $('#video').replaceChildren(id
    ? criar('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}`, title: 'Videoaula', allow: 'fullscreen; encrypted-media; picture-in-picture', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' })
    : criar('p', { textContent: 'A videoaula ainda não foi publicada.' }));
}

function desenhar() {
  const n = feitas.size, faltam = AULAS.length - n, pct = Math.round(n / AULAS.length * 100);
  document.documentElement.style.setProperty('--p', pct);
  $$('.pct').forEach((e) => { e.textContent = pct + '%'; });
  $$('.resumo').forEach((e) => { e.textContent = `${n} de ${AULAS.length} aulas concluídas · faltam ${faltam}`; });
  $('#proxima').textContent = faltam ? `Aula ${primeiraPendente() + 1}: ${AULAS[primeiraPendente()]}` : 'Você concluiu o curso! 🎉';
  $('#tituloAula').textContent = `Aula ${atual + 1}: ${AULAS[atual]}`;
  $('#concluir').textContent = feitas.has(atual) ? '✓ Concluída (desfazer)' : 'Marcar como concluída';
  mostrarVideo();
  $('#lista').replaceChildren(...AULAS.map((titulo, i) => {
    const li = criar('li'), b = criar('button', { type: 'button', textContent: `${feitas.has(i) ? '✅' : '⚪'} ${i + 1}. ${titulo}` });
    b.setAttribute('aria-current', i === atual);
    b.onclick = () => { atual = i; desenhar(); };
    li.append(b);
    return li;
  }));
  $('#faltam').replaceChildren(...AULAS.filter((_, i) => !feitas.has(i)).map((t) => criar('li', { textContent: t })));
  $('#certificado').textContent = faltam ? '🔒 Certificado liberado ao concluir as 12 aulas.' : '🎓 Curso concluído! Peça seu certificado ao instrutor.';
}

function listarMateriais(lista) {
  const validos = (Array.isArray(lista) ? lista : []).filter((m) => m && String(m.url).startsWith('https://'));
  $('#materiais').replaceChildren(...(validos.length ? validos.map((m) => {
    const li = criar('li');
    li.append(criar('span', { textContent: `📄 ${m.nome || 'Material'}` }), criar('a', { href: m.url, target: '_blank', rel: 'noopener', textContent: 'Abrir' }));
    return li;
  }) : [criar('li', { textContent: 'Os materiais ainda não foram publicados.' })]));
}

function abrir(tela) {
  $$('[data-secao]').forEach((s) => { s.hidden = s.dataset.secao !== tela; });
  $$('[data-tela]').forEach((b) => b.removeAttribute('aria-current'));
  $(`[data-tela="${tela}"]`).setAttribute('aria-current', 'page');
}

function telaLogin(mensagem) {
  $('#painel').hidden = true;
  $('#login').hidden = false;
  $('#botaoEntrar').disabled = false;
  $('#esqueci').disabled = false;
  $('#primeiro').disabled = false;
  if (mensagem !== undefined) $('#aviso').textContent = mensagem;
}

let recusa = '';
onAuthStateChanged(auth, async (usuario) => {
  const esta = ++sessao; // ignora respostas de uma sessão que já acabou
  if (!usuario) {
    feitas = new Set(); videos = {}; videoMostrado = null;
    $('#video').replaceChildren();
    $('#materiais').replaceChildren();
    telaLogin(recusa);
    recusa = '';
    return;
  }
  $('#aviso').textContent = 'Abrindo seu painel…';
  try {
    if (!usuario.emailVerified) {
      recusa = 'Confirme seu e-mail pelo link que enviamos (veja o spam) e depois toque em Entrar.';
      try { await sendEmailVerification(usuario); }
      catch (erro) { console.error(erro); }
      return signOut(auth);
    }
    const cadastro = await getDoc(doc(db, 'alunos', usuario.email));
    if (esta !== sessao) return;
    if (!cadastro.exists() || cadastro.data().liberado !== true) {
      recusa = 'Seu acesso ainda não foi liberado. Fale com o instrutor pelo WhatsApp.';
      return signOut(auth);
    }
    const conteudo = await getDoc(doc(db, 'curso', 'conteudo'));
    if (esta !== sessao) return;
    const aluno = cadastro.data(), curso = conteudo.data() || {};
    feitas = new Set((aluno.feitas || []).filter((i) => Number.isInteger(i) && i >= 0 && i < AULAS.length));
    videos = curso.videos || {};
    atual = primeiraPendente();
    $$('.nomeAluno').forEach((e) => { e.textContent = aluno.nome || 'aluno'; });
    $('#emailAluno').textContent = usuario.email;
    $('#erroPainel').textContent = '';
    $('#senha').value = '';
    listarMateriais(curso.materiais);
    $('#login').hidden = true;
    $('#painel').hidden = false;
    abrir('inicio');
    desenhar();
  } catch (erro) {
    console.error(erro);
    if (esta !== sessao) return;
    recusa = 'Não foi possível carregar seu cadastro. Tente de novo em instantes.';
    signOut(auth);
  }
});

$('#entrar').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#botaoEntrar').disabled = true;
  $('#aviso').textContent = 'Entrando…';
  try {
    await signInWithEmailAndPassword(auth, $('#email').value.trim(), $('#senha').value);
  } catch (erro) {
    $('#aviso').textContent = erro.code === 'auth/too-many-requests' ? 'Muitas tentativas. Aguarde alguns minutos.'
      : erro.code === 'auth/network-request-failed' ? 'Sem conexão com a internet.'
      : 'E-mail ou senha incorretos.';
  }
  $('#botaoEntrar').disabled = false;
});

$('#primeiro').addEventListener('click', async () => {
  const email = $('#email'), senha = $('#senha');
  if (!email.value.trim() || !email.checkValidity() || senha.value.length < 8) {
    $('#aviso').textContent = 'Primeiro acesso: digite seu e-mail e crie uma senha com pelo menos 8 caracteres.';
    return;
  }
  $('#primeiro').disabled = true;
  $('#aviso').textContent = 'Criando seu acesso…';
  try {
    await createUserWithEmailAndPassword(auth, email.value.trim(), senha.value); // segue em onAuthStateChanged
  } catch (erro) {
    $('#aviso').textContent = erro.code === 'auth/email-already-in-use' ? 'Este e-mail já tem acesso. Toque em Entrar ou em Recuperar minha senha.'
      : erro.code === 'auth/network-request-failed' ? 'Sem conexão com a internet.'
      : 'Não foi possível criar o acesso. Fale com o instrutor.';
  }
  $('#primeiro').disabled = false;
});

$('#esqueci').addEventListener('click', async () => {
  const email = $('#email');
  if (!email.value.trim() || !email.checkValidity()) { $('#aviso').textContent = 'Digite seu e-mail no campo acima.'; email.focus(); return; }
  try { await sendPasswordResetEmail(auth, email.value.trim()); }
  catch (erro) { if (erro.code === 'auth/network-request-failed') { $('#aviso').textContent = 'Sem conexão com a internet.'; return; } }
  $('#aviso').textContent = 'Se este e-mail estiver cadastrado, você receberá o link em instantes. Veja também o spam.';
});

$('#concluir').addEventListener('click', async () => {
  const antes = new Set(feitas);
  feitas.has(atual) ? feitas.delete(atual) : feitas.add(atual);
  desenhar();
  $('#erroPainel').textContent = '';
  try { await updateDoc(doc(db, 'alunos', auth.currentUser.email), { feitas: [...feitas].sort((a, b) => a - b) }); }
  catch (erro) {
    console.error(erro);
    feitas = antes;
    desenhar();
    $('#erroPainel').textContent = 'Não foi possível salvar o progresso. Tente novamente.';
  }
});
$('#sair').addEventListener('click', () => signOut(auth));
$$('[data-tela]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.tela)));
$('#continuar').addEventListener('click', () => { atual = primeiraPendente(); desenhar(); abrir('aulas'); });
