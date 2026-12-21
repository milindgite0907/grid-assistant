'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components';
import { Dismiss20Regular, Sparkle24Regular } from '@fluentui/react-icons';
import type { JSXElement } from '@fluentui/react-components';
import { useRowSummary } from '../../useRowSummary.js';
import type { RowSummaryDialogProps } from '../../types.js';
import { usePromptDialogStyles } from '../PromptDialog.styles.js';
import { RowSummaryBody, RowSummaryButtons } from '../RowSummaryParts.js';

const useStyles = makeStyles({
  surface: {
    width: '680px',
  },
  content: {
    minHeight: 0,
    overflowY: 'auto',
    padding: tokens.spacingHorizontalL,
  },
  summary: {
    padding: tokens.spacingHorizontalM,
    overflowWrap: 'anywhere',
    borderRadius: tokens.borderRadiusLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  actions: {
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalS,
  },
});

export function RowSummaryDialog(props: RowSummaryDialogProps): JSXElement {
  const { open, title, onDismiss, actions, showHighlights, showDisclaimer } = props;
  const model = useRowSummary({ active: open, ...props });
  const styles = useStyles();
  const dialogStyles = usePromptDialogStyles();
  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open) onDismiss();
      }}
    >
      <DialogSurface
        className={mergeClasses(dialogStyles.surface, styles.surface)}
        aria-label={model.labels.summaryFor(title)}
      >
        <DialogBody className={dialogStyles.body}>
          <DialogTitle
            className={dialogStyles.title}
            action={
              <Button
                type="button"
                appearance="subtle"
                icon={<Dismiss20Regular />}
                aria-label={model.labels.close}
                onClick={onDismiss}
              />
            }
          >
            <span className={dialogStyles.titleContent}>
              <span className={dialogStyles.titleIcon} aria-hidden="true">
                <Sparkle24Regular />
              </span>
              {title}
            </span>
          </DialogTitle>
          <DialogContent className={styles.content}>
            <div className={styles.summary}>
              <RowSummaryBody
                model={model}
                showHighlights={showHighlights}
                showDisclaimer={showDisclaimer}
              />
            </div>
          </DialogContent>
          <DialogActions className={mergeClasses(dialogStyles.actions, styles.actions)}>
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
