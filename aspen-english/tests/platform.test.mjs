import test from 'node:test';
import assert from 'node:assert/strict';

let answer = null;
const asked = [];
globalThis.claude = { use: async name => (name === 'downloads' ? { save: async file => { asked.push(file); if (answer) throw { code: answer }; return { status: 'saved' }; } } : null) };
const { saveFile } = await import('../app/js/platform.js');

test('saying no to a file is an answer, not a failure, and a file that could not be saved is told', async () => {
  await saveFile('copia.json', '{}');
  assert.deepEqual(asked, [{ filename: 'copia.json', data: '{}' }]);
  answer = 'declined';
  await assert.doesNotReject(saveFile('copia.json', '{}'));
  answer = 'unavailable';
  await assert.rejects(saveFile('copia.json', '{}'), { code: 'unavailable' });
});
