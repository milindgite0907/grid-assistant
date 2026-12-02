import * as React from 'react';
import type { DatasetMeta } from '../../shared/contracts';
import type { Features } from '../../shared/features';
import { buildComponentSnippet } from '../../shared/snippets';
import { CodeBlock } from './CodeBlock';

export function CodePanel({ features, meta }: { features: Features; meta?: DatasetMeta }): React.ReactElement {
  return (
    <section className="setup-section" aria-labelledby="code-title">
      <h3 id="code-title">Add this to your app</h3>
      <p className="setup-lead">
        Generated for the features you have switched on. Turn something off in the Features tab and its code disappears.
      </p>
      <CodeBlock label="React component code" testId="component-snippet"
        code={buildComponentSnippet(features, meta?.id, meta?.recordName)} />
      <h4>Install</h4>
      <CodeBlock label="Install" code={'npm install @fluentui-contrib/react-prompts @fluentui/react-components @fluentui/react-icons'} />
      <p className="setup-help">
        The components never call an AI service. Your backend does, so keys stay on the server. The backend in this
        repository (<code>examples/playground/server</code>) is a complete reference you can copy.
      </p>
    </section>
  );
}
