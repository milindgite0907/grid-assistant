import * as React from 'react';
import { Button, Tab, TabList } from '@fluentui/react-components';
import { CheckmarkRegular, CopyRegular } from '@fluentui/react-icons';

export type CodeFile = {
  /** The file name to create in your project, for example "RowSummaryButton.tsx". */
  name: string;
  code: string;
  /** One line on what the file is for. */
  note?: string;
};

/** Copies text. Falls back to a hidden textarea where the async clipboard is blocked, such as some embedded hosts. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}

export function CodeBlock({ files, label }: { files: CodeFile[]; label: string }) {
  const [active, setActive] = React.useState(files[0]?.name);
  const [status, setStatus] = React.useState('');
  const current = files.find((file) => file.name === active) ?? files[0];

  // Keep the selected tab valid when the set of files changes, for example in the builder.
  React.useEffect(() => {
    if (!files.some((file) => file.name === active)) setActive(files[0]?.name);
  }, [files, active]);

  React.useEffect(() => {
    if (!status) return undefined;
    const timer = window.setTimeout(() => setStatus(''), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (!current) return null;
  const copy = async (text: string, what: string) =>
    setStatus((await copyText(text)) ? `Copied ${what}.` : 'Copy failed. Select the code and copy it.');

  return (
    <div className="code-block" role="group" aria-label={label}>
      {files.length > 1 && (
        <TabList
          size="small"
          selectedValue={current.name}
          onTabSelect={(_, data) => setActive(String(data.value))}
          aria-label={`${label}: files`}
        >
          {files.map((file) => (
            <Tab key={file.name} value={file.name}>
              {file.name}
            </Tab>
          ))}
        </TabList>
      )}
      <div className="code-bar">
        <span className="code-name">
          <strong>{current.name}</strong>
          {current.note && <span className="code-note"> · {current.note}</span>}
        </span>
        <span className="code-actions">
          <Button
            size="small"
            appearance="primary"
            icon={status.startsWith('Copied') ? <CheckmarkRegular /> : <CopyRegular />}
            onClick={() => void copy(current.code, current.name)}
          >
            Copy
          </Button>
          {files.length > 1 && (
            <Button
              size="small"
              onClick={() =>
                void copy(
                  files.map((file) => `// ===== ${file.name} =====\n${file.code}`).join('\n\n'),
                  `all ${files.length} files`,
                )
              }
            >
              Copy all files
            </Button>
          )}
        </span>
      </div>
      <pre tabIndex={0} aria-label={`${current.name} source`}>
        <code>{current.code}</code>
      </pre>
      <span role="status" className="copy-status">
        {status}
      </span>
    </div>
  );
}
