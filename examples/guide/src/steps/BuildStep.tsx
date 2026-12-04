import * as React from 'react';
import { Button, Checkbox } from '@fluentui/react-components';
import { CodeBlock } from '../ui/CodeBlock';
import { generateFiles, noFeatures } from '../generate';
import type { Features } from '../generate';
import { Assembled } from './demos';
import { sources } from './sources';

const choices: { key: keyof Features; label: string; hint: string }[] = [
  { key: 'summary', label: 'Row summary', hint: 'A Summary button on each row' },
  { key: 'sparks', label: 'Prompt sparks', hint: 'A toolbar menu of quick questions' },
  { key: 'gallery', label: 'Prompt gallery', hint: 'A searchable gallery with input forms' },
  { key: 'askBox', label: 'Question box', hint: 'Free-text questions about the grid' },
  { key: 'translate', label: 'Translated text', hint: 'Labels you can reword or translate' },
];

const presets: { name: string; features: Features }[] = [
  { name: 'Just row summaries', features: { ...noFeatures, summary: true } },
  { name: 'Prompts only', features: { ...noFeatures, sparks: true, gallery: true } },
  {
    name: 'Everything',
    features: { summary: true, sparks: true, gallery: true, askBox: true, translate: false },
  },
];

export function BuildStep() {
  const [features, setFeatures] = React.useState<Features>(presets[0].features);
  const files = React.useMemo(() => generateFiles(features, sources), [features]);
  return (
    <div className="build">
      <fieldset className="picker">
        <legend>What do you want?</legend>
        <div className="presets">
          {presets.map((preset) => (
            <Button key={preset.name} size="small" onClick={() => setFeatures(preset.features)}>
              {preset.name}
            </Button>
          ))}
        </div>
        {choices.map((choice) => (
          <Checkbox
            key={choice.key}
            checked={features[choice.key]}
            onChange={(_, data) => setFeatures({ ...features, [choice.key]: !!data.checked })}
            label={`${choice.label}: ${choice.hint}`}
          />
        ))}
      </fieldset>

      {files.length === 0 ? (
        <p className="callout" role="status">
          Pick at least one of row summary, prompt sparks, prompt gallery, or the question box.
        </p>
      ) : (
        <>
          <h3>Your selection, live</h3>
          <div className="demo" data-testid="build-preview">
            <Assembled key={JSON.stringify(features)} features={features} />
          </div>
          <h3>Files to copy ({files.length})</h3>
          <ol className="how">
            <li>Install the package and wrap your app in a FluentProvider (step 2).</li>
            <li>Copy the files below into one folder, for example src/assistant/.</li>
            <li>
              Open <code>AssistantGrid.tsx</code> and adapt it to your grid: your row type, your columns, and
              your selection state. It uses a Fluent grid only as an example.
            </li>
            <li>
              Open <code>ai.ts</code> and point it at your backend (step 8). Until then it calls{' '}
              <code>/api</code> and shows an error.
            </li>
          </ol>
          <CodeBlock files={files} label="Generated files" />
        </>
      )}
    </div>
  );
}
