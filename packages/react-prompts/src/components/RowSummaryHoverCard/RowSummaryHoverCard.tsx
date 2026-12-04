'use client';

import * as React from 'react';
import {
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { useRowSummary } from '../../useRowSummary.js';
import type { RowSummaryHoverCardProps } from '../../types.js';
import { RowSummaryBody, RowSummaryButtons } from '../RowSummaryParts.js';

const useStyles = makeStyles({
  surface: { width: '360px', maxWidth: '90vw', padding: tokens.spacingHorizontalL },
  title: { display: 'block', marginBottom: tokens.spacingVerticalXS },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalXS,
    marginTop: tokens.spacingVerticalS,
  },
});

/** Opens an AI summary card next to any focusable trigger, on hover or click. */
export function RowSummaryHoverCard(props: RowSummaryHoverCardProps): JSXElement {
  const {
    title,
    children,
    trigger = 'hover',
    openDelayMs = 350,
    closeDelayMs = 300,
    placement = 'before',
    disabled,
    actions,
    showHighlights,
    showDisclaimer,
  } = props;
  const styles = useStyles();
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<number>();
  const clearTimer = React.useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  React.useEffect(() => clearTimer, [clearTimer]);
  const shown = open && !disabled;
  const model = useRowSummary({ active: shown, ...props });

  // Leaving before the delay ends must cancel the pending open without waiting for the close delay.
  const triggerElement = React.cloneElement(children, {
    onMouseLeave: (event: React.MouseEvent) => {
      if (!open) clearTimer();
      children.props.onMouseLeave?.(event);
    },
  });

  return (
    <Popover
      open={shown}
      openOnHover={trigger === 'hover'}
      mouseLeaveDelay={closeDelayMs}
      positioning={placement}
      withArrow
      onOpenChange={(event, data) => {
        if (!data.open) {
          clearTimer();
          // A click on a card that hover just opened must not close it again.
          if (trigger === 'hover' && event.type === 'click') return;
          setOpen(false);
        } else if (event.type === 'mouseenter' && !open) {
          clearTimer();
          timer.current = window.setTimeout(() => setOpen(true), openDelayMs);
        } else {
          clearTimer();
          setOpen(true);
        }
      }}
    >
      <PopoverTrigger disableButtonEnhancement>{triggerElement}</PopoverTrigger>
      <PopoverSurface
        role="dialog"
        className={styles.surface}
        aria-label={model.labels.summaryFor(title)}
      >
        <Text weight="semibold" className={styles.title}>
          {title}
        </Text>
        <RowSummaryBody
          model={model}
          showHighlights={showHighlights}
          showDisclaimer={showDisclaimer}
        />
        <div className={styles.actions}>
          <RowSummaryButtons model={model} actions={actions} />
        </div>
      </PopoverSurface>
    </Popover>
  );
}
