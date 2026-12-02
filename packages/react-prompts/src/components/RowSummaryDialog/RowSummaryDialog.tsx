import * as React from 'react';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle,
} from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { useRowSummary } from '../../useRowSummary';
import type { RowSummaryDialogProps } from '../../types';
import { RowSummaryBody, RowSummaryButtons } from '../RowSummaryParts';

export function RowSummaryDialog(props: RowSummaryDialogProps): JSXElement {
  const { open, title, onDismiss, actions, showHighlights, showDisclaimer } = props;
  const model = useRowSummary({ active: open, ...props });
  return (
    <Dialog open={open} onOpenChange={(_, data) => { if (!data.open) onDismiss(); }}>
      <DialogSurface aria-label={`Summary: ${title}`}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent>
            <RowSummaryBody model={model} showHighlights={showHighlights} showDisclaimer={showDisclaimer} />
          </DialogContent>
          <DialogActions>
            <RowSummaryButtons model={model} actions={actions} />
            <Button appearance="primary" onClick={onDismiss}>Close</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
