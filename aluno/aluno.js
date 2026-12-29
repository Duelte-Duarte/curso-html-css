import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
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

let feitas = new Set(), videos = {}, certificado = '', atual = 0, videoMostrado = null, sessao = 0;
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
  $('#certificado').textContent = certificado ? '🎓 Seu certificado está liberado! Toque em Baixar e escolha "Salvar como PDF".'
    : faltam ? '🔒 Certificado: conclua as 12 aulas e entregue o projeto final.'
    : '🎓 Curso concluído! Envie o projeto final ao instrutor para liberar o certificado.';
  $('#tituloFaltam').hidden = !faltam;
  // Projeto final: só depois das 12 aulas e enquanto o certificado não foi liberado.
  $('#enviarProjeto').hidden = faltam > 0 || !!certificado;
  const mensagem = `Olá! Sou ${$('.nomeAluno').textContent} (${$('#emailAluno').textContent}). Concluí as 12 aulas e estou enviando meu projeto final:`;
  $('#enviarProjeto').href = 'https://wa.me/5561996080383?text=' + encodeURIComponent(mensagem);
  $('#baixar').hidden = !certificado;
  document.body.classList.toggle('temDiploma', !!certificado);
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
  if (mensagem !== undefined) $('#aviso').textContent = mensagem;
}

let recusa = '';
onAuthStateChanged(auth, async (usuario) => {
  const esta = ++sessao; // ignora respostas de uma sessão que já acabou
  if (!usuario) {
    feitas = new Set(); videos = {}; certificado = ''; videoMostrado = null;
    document.body.classList.remove('temDiploma');
    $('#dipNome').textContent = $('#dipAssinatura').textContent = '';
    $('#video').replaceChildren();
    $('#materiais').replaceChildren();
    telaLogin(recusa);
    recusa = '';
    return;
  }
  $('#aviso').textContent = 'Abrindo seu painel…';
  try {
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
    certificado = /^\d{4}-\d{2}-\d{2}$/.test(aluno.certificado) ? aluno.certificado : '';
    $('#dipNome').textContent = $('#dipAssinatura').textContent = aluno.nome || '';
    if (certificado) {
      const br = (d) => d.split('-').reverse().join('/'), conferir = new URL('verificar.html', location.href);
      $('#dipPeriodo').textContent = aluno.inicio ? `Período: ${br(aluno.inicio)} a ${br(certificado)}` : `Concluído em ${br(certificado)}`;
      $('#dipLocal').textContent = aluno.cidade ? `${aluno.cidade}, ${new Date(certificado + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}` : '';
      $('#dipCodigo').textContent = aluno.codigo ? `Código de verificação: ${aluno.codigo} · Confira em ${conferir.host}${conferir.pathname}` : '';
    }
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
$('#baixar').addEventListener('click', () => window.print());
$('#sair').addEventListener('click', () => signOut(auth));
$$('[data-tela]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.tela)));
$('#continuar').addEventListener('click', () => { atual = primeiraPendente(); desenhar(); abrir('aulas'); });
