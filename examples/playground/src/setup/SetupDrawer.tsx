import * as React from 'react';
import {
  Button, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, OverlayDrawer, Tab, TabList, useId,
} from '@fluentui/react-components';
import { Dismiss24Regular, Settings24Regular } from '@fluentui/react-icons';
import type { DatasetMeta, GridRow, Health } from '../../shared/contracts';
import { defaultFeatures } from '../../shared/features';
import type { Features } from '../../shared/features';
import { CodePanel } from './CodePanel';
import { ConnectionPanel } from './ConnectionPanel';
import { FeaturesPanel } from './FeaturesPanel';
import { JsonPanel } from './JsonPanel';

const tabs = [
  { value: 'connection', label: 'Connection' },
  { value: 'features', label: 'Features' },
  { value: 'code', label: 'Code' },
  { value: 'json', label: 'JSON' },
] as const;
export type SetupTab = typeof tabs[number]['value'];

type Props = {
  open: boolean;
  tab: SetupTab;
  onTabChange: (tab: SetupTab) => void;
  onClose: () => void;
  health?: Health;
  onConnectionChanged: () => void;
  features: Features;
  onFeaturesChange: (next: Features) => string | undefined;
  meta?: DatasetMeta;
  rows: readonly GridRow[];
  fetchSummary: (rowId: string, signal: AbortSignal) => Promise<unknown>;
};

export function SetupDrawer(props: Props): React.ReactElement {
  const { open, tab, onTabChange, onClose } = props;
  const [draft, setDraft] = React.useState<Features>();
  const [saveError, setSaveError] = React.useState<string>();
  const prefix = useId('setup-tab');
  const close = (): void => {
    setDraft(undefined);
    setSaveError(undefined);
    onClose();
  };
  const edit = (next: Features): void => {
    setDraft(next);
    setSaveError(undefined);
  };
  return (
    <OverlayDrawer open={open} position="end" size="medium" modalType="non-modal" onOpenChange={(_, data) => { if (!data.open) close(); }}
      aria-label="Setup">
      <DrawerHeader className="setup-header">
        <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close setup" icon={<Dismiss24Regular />} onClick={close} />}>
          <span className="setup-heading">
            <span className="assistant-mark" aria-hidden="true"><Settings24Regular /></span>
            <span>Setup</span>
          </span>
        </DrawerHeaderTitle>
        <p className="setup-subtitle">Configure the workspace, inspect its requests, and copy the integration code.</p>
        <TabList aria-label="Setup sections" selectedValue={tab} onTabSelect={(_, data) => {
          const next = tabs.find(({ value }) => value === data.value);
          if (next) onTabChange(next.value);
        }}>
          {tabs.map(({ value, label }) => <Tab key={value} value={value} id={`${prefix}-${value}`}
            aria-controls={`${prefix}-${value}-panel`}>{label}</Tab>)}
        </TabList>
      </DrawerHeader>
      <DrawerBody>
        {tabs.map(({ value }) => (
          <div key={value} role="tabpanel" hidden={tab !== value} id={`${prefix}-${value}-panel`} aria-labelledby={`${prefix}-${value}`}>
            {tab === value && <>
              {value === 'connection' && <ConnectionPanel health={props.health} onChanged={props.onConnectionChanged} />}
              {value === 'features' && <FeaturesPanel features={draft ?? props.features} onChange={edit} />}
              {value === 'code' && <CodePanel features={props.features} meta={props.meta} />}
              {value === 'json' && <JsonPanel meta={props.meta} rows={props.rows} health={props.health} fetchSummary={props.fetchSummary} />}
            </>}
          </div>
        ))}
      </DrawerBody>
      {tab === 'features' && <DrawerFooter className="setup-footer">
        {saveError && <p className="setup-outcome error" role="alert">{saveError}</p>}
        <div className="setup-footer-actions">
          <Button appearance="subtle" onClick={() => edit(defaultFeatures)}>Reset defaults</Button>
          <div>
            <Button disabled={!draft} onClick={() => { setDraft(undefined); setSaveError(undefined); }}>Cancel</Button>
            <Button appearance="primary" disabled={!draft} onClick={() => {
              if (!draft) return;
              setSaveError(props.onFeaturesChange(draft));
              setDraft(undefined);
            }}>Save changes</Button>
          </div>
        </div>
      </DrawerFooter>}
    </OverlayDrawer>
  );
}
