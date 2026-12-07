import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { parseWebDeckHtml } from '../lib/lecture/webDeck.ts';
import { lecturePassUrl } from '../lib/lecture/passUrl.ts';

function connector({ rejectOwner = false, status = 200 } = {}) {
  const calls = [];
  const client = {
    async send(command) { calls.push(command.action); if (rejectOwner) throw new Error('not owner'); },
    teacherHeaders() { return { 'x-teacher-token': 'existing-session-secret' }; },
  };
  const source = readFileSync(new URL('../components/lecture/WebDeckConnect.tsx', import.meta.url), 'utf8') + '\nexport { connect };';
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, {
    exports,
    require(name) {
      if (name === '@/lib/live/client') return { liveClient: () => client };
      if (name === '@/lib/lecture/passUrl') return { lecturePassUrl };
      if (name === '@/lib/lecture/webDeck') return { parseWebDeckHtml };
      if (name === 'react' || name === 'react/jsx-runtime') return {};
      throw new Error(name);
    },
    async fetch(url, options) {
      calls.push('pass');
      assert.equal(calls[0], 'patch');
      assert.equal(options.headers['x-teacher-token'], 'existing-session-secret');
      assert.ok(!url.includes('existing-session-secret'));
      return { ok: status === 200, text: async () => '<title>test</title><section class="s" data-title="one" data-steps="1"></section>' };
    },
  });
  return { connect: exports.connect, calls };
}

test('CLS-61: initial connection registers existing ownership before requesting pass, then attaches deck', async () => {
  const { connect, calls } = connector();
  await connect('new-session', '/lectures/test/');
  assert.deepEqual(calls, ['patch', 'pass', 'webDeck']);
});
test('CLS-61: wrong owner stops before pass, failed pass stops before attachment', async () => {
  const wrong = connector({ rejectOwner: true });
  await assert.rejects(wrong.connect('owned', '/lectures/test/'), /not owner/);
  assert.deepEqual(wrong.calls, ['patch']);
  const denied = connector({ status: 403 });
  await assert.rejects(denied.connect('owned', '/lectures/test/'));
  assert.deepEqual(denied.calls, ['patch', 'pass']);
});
