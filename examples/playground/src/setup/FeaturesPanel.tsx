import * as React from 'react';
import { Button, Field, Select, Switch } from '@fluentui/react-components';
import { featurePresets, normalizeFeatures, summaryModeSchema } from '../../shared/features';
import type { Features } from '../../shared/features';

const modeLabels: Record<Features['rowSummary']['mode'], string> = {
  hover: 'Hover card: opens when you rest the pointer on Summary',
  click: 'Click card: opens on click only',
  dialog: 'Popup: a modal dialog',
};

export function FeaturesPanel({ features, onChange }: { features: Features; onChange: (next: Features) => void }): React.ReactElement {
  const summary = features.rowSummary;
  const setSummary = (patch: Partial<Features['rowSummary']>): void => onChange({ ...features, rowSummary: { ...summary, ...patch } });
  const toggle = (key: 'promptSparks' | 'promptGallery' | 'inspector') =>
    (_: unknown, data: { checked: boolean }) => onChange({ ...features, [key]: data.checked });

  return (
    <section className="setup-section" aria-labelledby="features-title">
      <h3 id="features-title">Turn features on or off</h3>
      <p className="setup-lead">
        Choose the capabilities you need. Save to apply your changes to the grid and update the Code tab.
      </p>
      <div className="preset-row" role="group" aria-label="Feature presets">
        {featurePresets.map((preset) => (
          <Button key={preset.id} size="small" appearance="outline" title={preset.description} onClick={() => onChange(preset.features)}>
            {preset.label}
          </Button>
        ))}
      </div>

      <section className="feature" aria-labelledby="summary-features">
        <h4 id="summary-features">Row summary</h4>
        <Switch label="Row summaries" checked={summary.enabled} onChange={(_, data) => setSummary({ enabled: data.checked })} />
        <p>A Summary action on every row, with an AI paragraph and highlights. Based on Power Apps row summaries.</p>
        {summary.enabled && (
          <div className="feature-options" role="group" aria-label="Row summary options">
            <Field label="How it opens">
              <Select value={summary.mode} onChange={(event) => setSummary({ mode: summaryModeSchema.parse(event.target.value) })}>
                {summaryModeSchema.options.map((mode) => <option key={mode} value={mode}>{modeLabels[mode]}</option>)}
              </Select>
            </Field>
            <Switch label="Copy button" checked={summary.copy} onChange={(_, data) => setSummary({ copy: data.checked })} />
            <Switch label="Refresh button" checked={summary.refresh} onChange={(_, data) => setSummary({ refresh: data.checked })} />
            <Switch label="Thumbs up / down" checked={summary.feedback} onChange={(_, data) => setSummary({ feedback: data.checked })} />
            <Switch label="Highlights (bullet points)" checked={summary.highlights} onChange={(_, data) => setSummary({ highlights: data.checked })} />
            <Switch label="“AI-generated” note" checked={summary.disclaimer} onChange={(_, data) => setSummary({ disclaimer: data.checked })} />
            <Switch label="Cache summaries per row" checked={summary.cache} onChange={(_, data) => setSummary({ cache: data.checked })} />
          </div>
        )}
      </section>
      <section className="feature" aria-labelledby="assistant-features">
        <h4 id="assistant-features">Conversation and prompts</h4>
        <Switch label="Assistant panel" checked={features.assistant}
          onChange={(_, data) => onChange(normalizeFeatures({ ...features, assistant: data.checked }))} />
        <p>Free-form questions that know the current view. Prompt sparks answer here.</p>
        <Switch label="Prompt sparks" checked={features.promptSparks} disabled={!features.assistant} onChange={toggle('promptSparks')} />
        <p>A header menu of guided prompts that carry the grid's selection, filters, and sort order.
          {!features.assistant && ' Needs the assistant panel to show answers.'}</p>
        {features.promptSparks && (
          <div className="feature-options">
            <Switch label="Prompt gallery" checked={features.promptGallery} onChange={toggle('promptGallery')} />
            <p>A searchable library with parameter forms, opened from the sparks menu.</p>
          </div>
        )}
      </section>
      <section className="feature" aria-labelledby="inspector-features">
        <h4 id="inspector-features">Transparency</h4>
        <Switch label="Context inspector" checked={features.inspector} onChange={toggle('inspector')} />
        <p>Shows exactly what leaves the browser: IDs, filters, sorting, and verified aggregates, never raw rows.</p>
      </section>
    </section>
  );
}
