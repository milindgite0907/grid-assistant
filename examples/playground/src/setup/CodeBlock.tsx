import * as React from 'react';
import { Button } from '@fluentui/react-components';
import { CopyRegular } from '@fluentui/react-icons';

export function CodeBlock({ code, label, testId }: { code: string; label: string; testId?: string }): React.ReactElement {
  const [status, setStatus] = React.useState('');
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setStatus('Copied');
    } catch {
      setStatus('Copy is unavailable in this browser context');
    }
  };
  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span>{label}</span>
        <Button size="small" appearance="subtle" icon={<CopyRegular />} onClick={() => void copy()}>Copy</Button>
        <span role="status" className="visually-hidden">{status}</span>
      </div>
      <pre data-testid={testId} tabIndex={0} aria-label={label}>{code}</pre>
    </div>
  );
}
