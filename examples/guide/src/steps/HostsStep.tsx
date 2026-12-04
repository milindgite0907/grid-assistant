import * as React from 'react';
import { Link, Tab, TabList } from '@fluentui/react-components';
import { CodeBlock } from '../ui/CodeBlock';
import { hosts } from './snippets';

/** Returns true when `version` is at least `minimum`, comparing major.minor.patch numerically. */
export function versionAtLeast(version: string, minimum: string): boolean {
  const parse = (text: string) => text.split('-')[0].split('.').map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(version);
  const b = parse(minimum);
  for (let index = 0; index < 3; index++) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) > (b[index] ?? 0);
  }
  return true;
}

export function CompatCheck() {
  const ok = versionAtLeast(React.version, '18.3.1');
  return (
    <div className="compat" role="status">
      <p>
        <strong>React {React.version}</strong> is running this page.{' '}
        {ok ? 'That meets the minimum (18.3.1).' : 'That is below the minimum (18.3.1).'}
      </p>
      <p className="demo-caption">
        The same check in your host: open the browser console in your app and look at{' '}
        <code>React.version</code>, or run <code>npm ls react</code>.
      </p>
    </div>
  );
}

export function HostsStep() {
  const [id, setId] = React.useState(hosts[0].id);
  const host = hosts.find((entry) => entry.id === id) ?? hosts[0];
  return (
    <div className="hosts">
      <p className="callout" role="note">
        These recipes come from Microsoft's documentation and the package's requirements. We have not
        run this package inside a PCF, code app, or Power Pages host, so test in yours.
      </p>
      <TabList
        selectedValue={id}
        onTabSelect={(_, data) => setId(String(data.value))}
        aria-label="Where will it run?"
      >
        {hosts.map((entry) => (
          <Tab key={entry.id} value={entry.id}>
            {entry.name}
          </Tab>
        ))}
      </TabList>
      <div className="host-body" key={host.id}>
        <p>
          <strong>{host.verdict}</strong>
        </p>
        <ul>
          {host.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <CodeBlock files={host.files} label={`${host.name} code`} />
        <p>
          Source:{' '}
          <Link href={host.doc.url} target="_blank" rel="noreferrer">
            {host.doc.label}
          </Link>
        </p>
      </div>
    </div>
  );
}
