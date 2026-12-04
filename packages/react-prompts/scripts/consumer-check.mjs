// Verifies the package the way a consumer receives it: pack the real tarball, unpack it into an
// isolated app, type-check and bundle that app, and enforce size and tree-shaking budgets.
//
// It runs offline. The app lives inside this repository's tree, so `react` and `@fluentui/*`
// resolve from the root node_modules while our package resolves from the unpacked tarball only.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(packageDir, '.consumer-tests');
const app = join(root, 'app');
const installed = join(app, 'node_modules', '@fluentui-contrib', 'react-prompts');
const require = createRequire(join(packageDir, 'package.json'));

// Budgets are gzip bytes. React and Fluent are external, as they are in a real app.
const budgets = { tarball: 28 * 1024, helpersOnly: 1024, components: 8 * 1024 };
const expectedExports = [
  'PromptGalleryModal',
  'PromptSparksMenu',
  'RowSummaryDialog',
  'RowSummaryHoverCard',
  'buildPromptMessage',
  'defaultPromptLabels',
  'defaultRowSummaryLabels',
  'rowSummaryToMarkdown',
  'useRowSummary',
];

const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
  if (!ok) failures.push(message);
};
const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const npm = (args, cwd) =>
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
    cwd,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
const gzipSize = (file) => gzipSync(readFileSync(file)).length;

rmSync(root, { recursive: true, force: true });
mkdirSync(installed, { recursive: true });
mkdirSync(join(app, 'src'), { recursive: true });

// 1. Pack and unpack the real artifact.
const [packed] = JSON.parse(npm(['pack', '--json', '--pack-destination', root], packageDir));
run('tar', ['-xzf', join(root, packed.filename), '-C', installed, '--strip-components=1']);
check(
  packed.size <= budgets.tarball,
  `tarball is ${packed.size} bytes (budget ${budgets.tarball})`,
);
const shipped = packed.files.map((file) => file.path);
const unwanted = shipped.filter((file) => /\.(test|spec)\.|\/stories\/|\.map$|^src\//.test(file));
check(
  unwanted.length === 0,
  `tarball ships no tests, stories, sources, or source maps${unwanted.length ? `: ${unwanted.join(', ')}` : ''}`,
);
check(
  shipped.includes('CHANGELOG.md') && shipped.includes('README.md') && shipped.includes('LICENSE'),
  'tarball includes README, CHANGELOG, and LICENSE',
);

// 2. The consumer: real imports, plus a negative type test that proves the declarations are enforced.
writeFileSync(
  join(app, 'package.json'),
  JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
);
writeFileSync(
  join(app, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'NodeNext',
      moduleResolution: 'NodeNext',
      jsx: 'react-jsx',
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    },
    include: ['src'],
  }),
);
writeFileSync(
  join(app, 'src', 'helpers.ts'),
  [
    "import { buildPromptMessage, rowSummaryToMarkdown } from '@fluentui-contrib/react-prompts';",
    "export const text = buildPromptMessage('Hello {Name}', { Name: 'Ada' }) + rowSummaryToMarkdown({ summary: 'One.', highlights: ['Two.'] });",
    '',
  ].join('\n'),
);
writeFileSync(
  join(app, 'src', 'components.tsx'),
  [
    "import * as React from 'react';",
    "import { PromptGalleryModal, PromptSparksMenu, RowSummaryDialog, RowSummaryHoverCard, useRowSummary } from '@fluentui-contrib/react-prompts';",
    "import type { PromptDefinition, PromptSubmission, RowSummary } from '@fluentui-contrib/react-prompts';",
    "const prompts: PromptDefinition[] = [{ id: 'a', displayPrompt: 'Ask', showInSparks: true }];",
    "const load = async (): Promise<RowSummary> => ({ summary: 'ok' });",
    'export function App(): React.ReactElement {',
    '  const model = useRowSummary({ active: false, loadSummary: load });',
    '  return (',
    '    <>',
    '      <PromptSparksMenu prompts={prompts} onSubmit={(request: PromptSubmission) => void request.promptId} />',
    '      <PromptGalleryModal open={false} prompts={prompts} onDismiss={() => undefined} onSubmit={() => undefined} />',
    '      <RowSummaryDialog open={false} title="t" loadSummary={load} onDismiss={() => undefined} />',
    '      <RowSummaryHoverCard title="t" loadSummary={load}><button>{model.state.status}</button></RowSummaryHoverCard>',
    '      {/* @ts-expect-error title must be a string */}',
    '      <RowSummaryHoverCard title={1} loadSummary={load}><button>x</button></RowSummaryHoverCard>',
    '    </>',
    '  );',
    '}',
    '',
  ].join('\n'),
);
writeFileSync(
  join(app, 'vite.config.mjs'),
  [
    'export default {',
    "  logLevel: 'error',",
    '  build: {',
    '    minify: true, emptyOutDir: true,',
    "    lib: { entry: { helpers: 'src/helpers.ts', components: 'src/components.tsx' }, formats: ['es'] },",
    '    rollupOptions: { external: [/^react(\\/|$)/, /^react-dom(\\/|$)/, /^@fluentui\\/(?!react-prompts)/] },',
    '  },',
    '};',
    '',
  ].join('\n'),
);

// 3. Type-check against the packed declarations, then bundle through the exports map.
try {
  run(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', app], app);
  check(true, 'consumer type-checks against the packed declarations (and rejects a wrong prop)');
} catch (error) {
  check(false, `consumer type-check failed:\n${error.stdout}${error.stderr}`);
}
try {
  run(
    process.execPath,
    [
      join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js'),
      'build',
      '--config',
      'vite.config.mjs',
    ],
    app,
  );
} catch (error) {
  check(false, `consumer bundle failed:\n${error.stdout}${error.stderr}`);
}
const out = join(app, 'dist');
const files = readdirSync(out);
if (files.includes('helpers.js') && files.includes('components.js')) {
  const helpers = readFileSync(join(out, 'helpers.js'), 'utf8');
  check(
    !/from\s*["'](react|@fluentui)/.test(helpers),
    'importing only the helpers pulls in no React or Fluent code (tree-shakeable)',
  );
  check(
    gzipSize(join(out, 'helpers.js')) <= budgets.helpersOnly,
    `helpers-only bundle is ${gzipSize(join(out, 'helpers.js'))} bytes gzip (budget ${budgets.helpersOnly})`,
  );
  check(
    gzipSize(join(out, 'components.js')) <= budgets.components,
    `component bundle is ${gzipSize(join(out, 'components.js'))} bytes gzip (budget ${budgets.components})`,
  );
}

// 4. The public surface is exactly what the docs promise. Fluent's own entry cannot be imported by name
// from raw Node ESM (only bundlers load it), so read the compiler-generated entry file instead.
const entry = readFileSync(join(installed, 'dist', 'index.js'), 'utf8');
const exported = [...entry.matchAll(/^export \{([^}]+)\} from/gm)]
  .flatMap((match) => match[1].split(',').map((name) => name.trim()))
  .sort();
check(
  JSON.stringify(exported) === JSON.stringify(expectedExports),
  `public exports are ${expectedExports.join(', ')}`,
);
check(
  /^'use client';/m.test(
    readFileSync(
      join(installed, 'dist', 'components', 'RowSummaryHoverCard', 'RowSummaryHoverCard.js'),
      'utf8',
    ),
  ),
  "component modules keep 'use client'",
);
check(
  !/^'use client';/m.test(entry) &&
    !/^'use client';/m.test(readFileSync(join(installed, 'dist', 'promptUtils.js'), 'utf8')),
  "the entry and helper modules have no 'use client', so helpers also work in Server Components",
);

rmSync(join(root, packed.filename), { force: true });
// The scratch app sits inside the package folder, where Playwright's component-test discovery would
// pick it up. Remove it unless asked to keep it for debugging.
if (!process.env.CONSUMER_CHECK_KEEP) rmSync(root, { recursive: true, force: true });
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nPacked artifact verified.');
