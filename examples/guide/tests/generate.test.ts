import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { generateFiles, noFeatures, sourceNames, usesAssistant } from '../src/generate.ts';
import type { Features, Sources } from '../src/generate.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sources = Object.fromEntries(
  sourceNames.map((name) => [name, readFileSync(join(root, 'src', 'features', name), 'utf8')]),
) as Sources;

const keys = ['summary', 'sparks', 'gallery', 'askBox', 'translate'] as const;
const combinations: Features[] = Array.from({ length: 2 ** keys.length }, (_, mask) => ({
  ...noFeatures,
  ...Object.fromEntries(keys.map((key, index) => [key, (mask & (1 << index)) !== 0])),
}));
const label = (f: Features) => keys.filter((key) => f[key]).join('+') || 'nothing';

test('selecting nothing, or only translation, produces no files', () => {
  assert.deepEqual(generateFiles(noFeatures, sources), []);
  assert.deepEqual(generateFiles({ ...noFeatures, translate: true }, sources), []);
});

test('each feature adds exactly the files it needs, and nothing else', () => {
  const names = (f: Partial<Features>) => generateFiles({ ...noFeatures, ...f }, sources).map((file) => file.name);
  assert.deepEqual(names({ summary: true }), ['AssistantGrid.tsx', 'RowSummaryButton.tsx', 'ai.ts']);
  assert.deepEqual(names({ sparks: true }), [
    'AssistantGrid.tsx',
    'GridPromptSparks.tsx',
    'AskPanel.tsx',
    'useAssistant.ts',
    'gridContext.ts',
    'ai.ts',
  ]);
  assert.ok(names({ gallery: true }).includes('PromptGalleryButton.tsx'));
  assert.ok(!names({ gallery: true }).includes('GridPromptSparks.tsx'));
  assert.ok(names({ askBox: true }).includes('useAssistant.ts'));
  assert.ok(!names({ summary: true }).includes('useAssistant.ts'), 'summary alone needs no assistant');
  assert.ok(names({ summary: true, translate: true }).includes('labels.ts'));
});

test('the wiring only references what it imports', () => {
  for (const f of combinations) {
    const files = generateFiles(f, sources);
    if (!files.length) continue;
    const wiring = files[0].code;
    assert.equal(wiring.includes('RowSummaryButton'), f.summary, label(f));
    assert.equal(wiring.includes('GridPromptSparks'), f.sparks, label(f));
    assert.equal(wiring.includes('PromptGalleryButton'), f.gallery, label(f));
    assert.equal(wiring.includes('AskPanel'), usesAssistant(f), label(f));
    assert.equal(wiring.includes('showQuestionBox={false}'), usesAssistant(f) && !f.askBox, label(f));
  }
});

test('every combination of features type-checks, under strict settings, exactly as copied', () => {
  const scratch = join(root, '.generated-check');
  rmSync(scratch, { recursive: true, force: true });
  const written: string[] = [];
  for (const f of combinations) {
    for (const file of generateFiles(f, sources)) {
      const path = join(scratch, label(f), file.name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file.code);
      written.push(path);
    }
  }
  try {
    assert.ok(written.length > 100, 'expected files for every combination');
    const program = ts.createProgram(written, {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noEmit: true,
      skipLibCheck: true,
      lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
      types: [],
      baseUrl: root,
      paths: { '@fluentui-contrib/react-prompts': ['../../packages/react-prompts/src/index.ts'] },
    });
    const problems = ts
      .getPreEmitDiagnostics(program)
      .filter((diagnostic) => diagnostic.file && diagnostic.file.fileName.includes('.generated-check'))
      .map((diagnostic) => {
        const { line } = diagnostic.file!.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
        const where = diagnostic.file!.fileName.split('.generated-check')[1];
        return `${where}:${line + 1} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`;
      });
    assert.deepEqual(problems, []);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
