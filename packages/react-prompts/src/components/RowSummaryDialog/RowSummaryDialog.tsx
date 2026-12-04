'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { useRowSummary } from '../../useRowSummary.js';
import type { RowSummaryDialogProps } from '../../types.js';
import { RowSummaryBody, RowSummaryButtons } from '../RowSummaryParts.js';

export function RowSummaryDialog(props: RowSummaryDialogProps): JSXElement {
  const { open, title, onDismiss, actions, showHighlights, showDisclaimer } = props;
  const model = useRowSummary({ active: open, ...props });
  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open) onDismiss();
      }}
    >
      <DialogSurface aria-label={model.labels.summaryFor(title)}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent>
            <RowSummaryBody
              model={model}
              showHighlights={showHighlights}
              showDisclaimer={showDisclaimer}
            />
          </DialogContent>
          <DialogActions>
            <RowSummaryButtons model={model} actions={actions} />
            <Button appearance="primary" onClick={onDismiss}>
              {model.labels.close}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
