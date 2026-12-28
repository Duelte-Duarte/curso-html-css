// DEMONSTRAÇÃO: não há autenticação. O login real precisa ser conferido em um servidor.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const AULAS = ['Como a web funciona', 'Estrutura do HTML', 'Tags principais', 'Listas, links e imagens', 'Semântica e formulários', 'Introdução ao CSS3', 'Cores, textos e fontes', 'Box Model', 'Display e position', 'Flexbox e Grid', 'Responsividade', 'Projeto final'];
const CHAVE = 'demoAluno';
const INICIAL = [0, 1, 2, 3, 4];

let feitas = new Set(INICIAL);
try { const salvo = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(salvo)) feitas = new Set(salvo); } catch {}
const primeiraPendente = () => Math.max(0, AULAS.findIndex((_, i) => !feitas.has(i)));
let atual = primeiraPendente();

function desenhar() {
  const n = feitas.size, faltam = AULAS.length - n, pct = Math.round(n / AULAS.length * 100);
  document.documentElement.style.setProperty('--p', pct);
  $$('.pct').forEach((e) => { e.textContent = pct + '%'; });
  $$('.resumo').forEach((e) => { e.textContent = `${n} de ${AULAS.length} aulas concluídas · faltam ${faltam}`; });
  $('#proxima').textContent = faltam ? `Aula ${primeiraPendente() + 1}: ${AULAS[primeiraPendente()]}` : 'Você concluiu o curso! 🎉';
  $('#tituloAula').textContent = `Aula ${atual + 1}: ${AULAS[atual]}`;
  $('#concluir').textContent = feitas.has(atual) ? '✓ Concluída (desfazer)' : 'Marcar como concluída';
  $('#lista').replaceChildren(...AULAS.map((titulo, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${feitas.has(i) ? '✅' : '⚪'} ${i + 1}. ${titulo}`;
    b.setAttribute('aria-current', i === atual);
    b.onclick = () => { atual = i; desenhar(); };
    li.append(b);
    return li;
  }));
  $('#faltam').replaceChildren(...AULAS.filter((_, i) => !feitas.has(i)).map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  $('#certificado').textContent = faltam ? '🔒 Certificado liberado ao concluir as 12 aulas.' : '🎓 Certificado liberado!';
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify([...feitas])); } catch {}
  desenhar();
}
function abrir(tela) {
  $$('[data-secao]').forEach((s) => { s.hidden = s.dataset.secao !== tela; });
  $$('[data-tela]').forEach((b) => b.toggleAttribute('aria-current', false));
  $(`[data-tela="${tela}"]`).setAttribute('aria-current', 'page');
}
function mostrar(logado) {
  $('#login').hidden = logado;
  $('#painel').hidden = !logado;
  if (logado) abrir('inicio');
}

$('#materiais').replaceChildren(...['Apostila do curso', 'Slides das aulas', 'Exercícios', 'Arquivos de exemplo', 'Modelo do projeto final'].map((nome) => {
  const li = document.createElement('li');
  li.append(`📄 ${nome}`, Object.assign(document.createElement('span'), { textContent: 'exemplo' }));
  return li;
}));
$('#entrar').addEventListener('submit', (e) => { e.preventDefault(); mostrar(true); });
$('#sair').addEventListener('click', () => mostrar(false));
$$('[data-tela]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.tela)));
$('#continuar').addEventListener('click', () => { atual = primeiraPendente(); desenhar(); abrir('aulas'); });
$('#concluir').addEventListener('click', () => { feitas.has(atual) ? feitas.delete(atual) : feitas.add(atual); salvar(); });
$('#zerar').addEventListener('click', () => { feitas = new Set(INICIAL); atual = primeiraPendente(); salvar(); });
desenhar();
