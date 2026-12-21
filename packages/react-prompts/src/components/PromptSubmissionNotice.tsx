'use client';

import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Dismiss20Regular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  notice: {
    flexShrink: 0,
    overflowWrap: 'anywhere',
    borderRadius: tokens.borderRadiusLarge,
  },
  title: {
    display: 'block',
  },
});

export function PromptSubmissionNotice({
  id,
  title,
  message,
  intent,
  dismiss,
}: {
  id: string;
  title: string;
  message: string;
  intent: 'warning' | 'error';
  dismiss?: { label: string; onClick: () => void };
}) {
  const styles = useStyles();
  return (
    <MessageBar id={id} role="alert" intent={intent} layout="multiline" className={styles.notice}>
      <MessageBarBody>
        <MessageBarTitle className={styles.title}>{title}</MessageBarTitle> {message}
      </MessageBarBody>
      {dismiss && (
        <MessageBarActions
          containerAction={
            <Button
              type="button"
              appearance="subtle"
              icon={<Dismiss20Regular />}
              aria-label={dismiss.label}
              onClick={dismiss.onClick}
            />
          }
        />
      )}
    </MessageBar>
  );
}
