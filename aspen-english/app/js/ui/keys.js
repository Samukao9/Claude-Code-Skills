// Keyboard shortcuts. They sleep while the learner writes.
import { h, dialog } from './dom.js';
import { openFinder } from './finder.js';

const LIST = [['/', 'Buscar no curso'], ['1 a 4', 'Escolher uma opção da pergunta'], ['Enter', 'Continuar, quando a atividade terminou'], ['Esc', 'Fechar o que está aberto'], ['?', 'Ver esta lista']];
export const shortcuts = () => h('dl', { class: 'keys' }, LIST.map(([k, what]) => [h('dt', {}, h('kbd', {}, k)), h('dd', {}, what)]));

const typing = e => e.target.closest?.('input, textarea, select, [contenteditable]');
export function listenKeys() {
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || typing(e) || document.querySelector('dialog[open]')) return;
    if (e.key === '/') { e.preventDefault(); openFinder(); return; }
    if (e.key === '?') { e.preventDefault(); dialog('Atalhos do teclado', shortcuts()); return; }
    if (/^[1-4]$/.test(e.key)) {
      const options = document.querySelectorAll('.stage .option'), o = options[e.key - 1];
      if (o && !o.disabled) { e.preventDefault(); o.click(); }
    }
  });
}
