import * as React from 'react';
import {
  Button, DrawerBody, DrawerHeader, DrawerHeaderTitle, OverlayDrawer, Tab, TabList,
} from '@fluentui/react-components';
import { Dismiss24Regular } from '@fluentui/react-icons';
import type { SelectTabData, SelectTabEvent } from '@fluentui/react-components';
import type { DatasetMeta, GridRow, Health } from '../../shared/contracts';
import type { Features } from '../../shared/features';
import { CodePanel } from './CodePanel';
import { ConnectionPanel } from './ConnectionPanel';
import { FeaturesPanel } from './FeaturesPanel';
import { JsonPanel } from './JsonPanel';

export type SetupTab = 'connection' | 'features' | 'code' | 'json';

type Props = {
  open: boolean;
  tab: SetupTab;
  onTabChange: (tab: SetupTab) => void;
  onClose: () => void;
  health?: Health;
  onConnectionChanged: () => void;
  features: Features;
  onFeaturesChange: (next: Features) => void;
  meta?: DatasetMeta;
  rows: readonly GridRow[];
  fetchSummary: (rowId: string, signal: AbortSignal) => Promise<unknown>;
};

export function SetupDrawer(props: Props): React.ReactElement {
  const { open, tab, onTabChange, onClose } = props;
  return (
    // Non-modal so the grid behind it stays usable and reacts to every toggle.
    <OverlayDrawer open={open} position="end" size="medium" modalType="non-modal" onOpenChange={(_, data) => { if (!data.open) onClose(); }}
      aria-label="Setup">
      <DrawerHeader>
        <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close setup" icon={<Dismiss24Regular />} onClick={onClose} />}>
          Setup
        </DrawerHeaderTitle>
        <TabList selectedValue={tab} onTabSelect={(_: SelectTabEvent, data: SelectTabData) => onTabChange(data.value as SetupTab)}>
          <Tab value="connection">Connection</Tab>
          <Tab value="features">Features</Tab>
          <Tab value="code">Code</Tab>
          <Tab value="json">JSON</Tab>
        </TabList>
      </DrawerHeader>
      <DrawerBody>
        {tab === 'connection' && <ConnectionPanel health={props.health} onChanged={props.onConnectionChanged} />}
        {tab === 'features' && <FeaturesPanel features={props.features} onChange={props.onFeaturesChange} />}
        {tab === 'code' && <CodePanel features={props.features} meta={props.meta} />}
        {tab === 'json' && <JsonPanel meta={props.meta} rows={props.rows} health={props.health} fetchSummary={props.fetchSummary} />}
      </DrawerBody>
    </OverlayDrawer>
  );
}
