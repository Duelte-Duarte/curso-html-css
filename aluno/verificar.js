import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (s) => document.querySelector(s);
const db = getFirestore(initializeApp(firebaseConfig));
const br = (d) => String(d).split('-').reverse().join('/');

async function conferir() {
  const codigo = $('#codigo').value.trim().toUpperCase();
  $('#dados').replaceChildren();
  if (!/^DUE-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(codigo)) { $('#resultado').textContent = 'Digite o código como está no certificado.'; return; }
  $('#resultado').textContent = 'Consultando…';
  try {
    const registro = await getDoc(doc(db, 'certificados', codigo));
    if (!registro.exists()) { $('#resultado').textContent = '❌ Nenhum certificado válido com este código.'; return; }
    const c = registro.data();
    $('#resultado').textContent = '✅ Certificado válido';
    $('#dados').replaceChildren(...[
      `Aluno: ${c.nome}`,
      'Curso livre: HTML e CSS – Fundamentos do Desenvolvimento Web',
      'Carga horária: 18 horas',
      `Período: ${br(c.inicio)} a ${br(c.data)}`,
      `Cidade: ${c.cidade}`,
      'Instrutor: Duelte Glebchen Dias Brasil Duarte'
    ].map((texto) => Object.assign(document.createElement('li'), { textContent: texto })));
  } catch (erro) {
    console.error(erro);
    $('#resultado').textContent = 'Não foi possível consultar agora. Tente novamente.';
  }
}

$('#consulta').addEventListener('submit', (e) => { e.preventDefault(); conferir(); });
const inicial = new URLSearchParams(location.search).get('c');
if (inicial) { $('#codigo').value = inicial; conferir(); }
