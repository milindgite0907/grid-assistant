import type { CodeFile } from '../ui/CodeBlock';

export const installTerminal: CodeFile = {
  name: 'terminal',
  note: 'the package is not on npm yet, so build a tarball once',
  code: `# 1. Build the package tarball (once)
git clone https://github.com/milindgite0907/grid-assistant.git
cd grid-assistant
npm ci
npm run build --workspace=@fluentui-contrib/react-prompts
npm pack --workspace=@fluentui-contrib/react-prompts
# creates fluentui-contrib-react-prompts-0.0.1.tgz in this folder

# 2. In YOUR app, install the tarball and its peer dependencies
cd path/to/your-app
npm install path/to/grid-assistant/fluentui-contrib-react-prompts-0.0.1.tgz
npm install react@^18.3.1 react-dom@^18.3.1 @fluentui/react-components@^9.70.0 @fluentui/react-icons
`,
};

export const providerFile: CodeFile = {
  name: 'main.tsx',
  note: 'the components need a Fluent provider above them',
  code: `import { createRoot } from 'react-dom/client';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <FluentProvider theme={webLightTheme}>
    <App />
  </FluentProvider>,
);
`,
};

export type Host = {
  id: string;
  name: string;
  verdict: string;
  /** Plain-language facts, each traceable to the linked page. */
  facts: string[];
  files: CodeFile[];
  doc: { label: string; url: string };
};

export const hosts: Host[] = [
  {
    id: 'react',
    name: 'Any React app',
    verdict: 'Works as is. This is how the guide itself runs.',
    facts: [
      'Needs React 18.3.1 or newer (19 works) and Fluent UI 9.70 or newer.',
      'Wrap your app in FluentProvider once, as in main.tsx on the Install step.',
      'Copy the feature files and the AssistantGrid.tsx from the last step. Point ai.ts at your backend.',
    ],
    files: [providerFile],
    doc: { label: 'Fluent UI React v9', url: 'https://react.fluentui.dev' },
  },
  {
    id: 'code-apps',
    name: 'Power Apps code apps',
    verdict: 'Works. A code app is your own React app, so you pick the React version.',
    facts: [
      'Code apps are React, TypeScript, and Vite apps that run inside Power Apps.',
      'Check that npm ls react shows 18.3.1 or newer. If the template pins an older React, upgrade it first.',
      'ai.ts is the only file that calls a service. Replace its fetch with whatever your app is allowed to call, and keep AI keys on a server.',
    ],
    files: [
      {
        name: 'terminal',
        note: 'start from the Vite template, then add the package',
        code: `npx degit microsoft/PowerAppsCodeApps/templates/vite my-app
cd my-app
npm install
npm ls react            # must show 18.3.1 or newer
npm install path/to/fluentui-contrib-react-prompts-0.0.1.tgz
npm install @fluentui/react-components@^9.70.0 @fluentui/react-icons
npm run dev
`,
      },
      providerFile,
    ],
    doc: {
      label: 'Power Apps code apps (Microsoft Learn)',
      url: 'https://learn.microsoft.com/en-us/power-apps/developer/code-apps/',
    },
  },
  {
    id: 'pcf',
    name: 'PCF code component',
    verdict:
      'Possible, but not with the platform libraries. Use a standard control that bundles its own React.',
    facts: [
      'Microsoft Learn lists the platform libraries as React 16.14.0 (17.0.2 is loaded in model-driven apps) and Fluent 9 up to 9.46.2.',
      'This package needs React 18.3.1 or newer and Fluent 9.70 or newer, so a virtual (platform library) control cannot use it.',
      'A standard control (control-type="standard") bundles what it imports. Render with createRoot into the container and unmount in destroy.',
      'Map your dataset to GridState: selected record ids, filters, and sorting. The feature files then work unchanged.',
    ],
    files: [
      {
        name: 'terminal',
        note: 'a standard control, not "-fw react"',
        code: `pac pcf init --namespace Contoso --name GridAssistantControl --template dataset
cd GridAssistantControl
npm install
npm install react@18.3.1 react-dom@18.3.1 @fluentui/react-components@^9.70.0 @fluentui/react-icons
npm install path/to/fluentui-contrib-react-prompts-0.0.1.tgz
npm start
`,
      },
      {
        name: 'ControlManifest.Input.xml',
        note: 'the key lines',
        code: `<control namespace="Contoso" constructor="GridAssistantControl" version="0.0.1"
         display-name-key="GridAssistantControl" description-key="GridAssistantControl"
         control-type="standard">
  <!-- ...your dataset property... -->
  <resources>
    <code path="index.ts" order="1" />
    <!-- No <platform-library> elements: this control bundles its own React and Fluent. -->
  </resources>
</control>
`,
      },
      {
        name: 'index.ts',
        note: 'render into the container the platform gives you',
        code: `import * as React from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { IInputs, IOutputs } from './generated/ManifestTypes';
import { AssistantGrid } from './AssistantGrid'; // from the last step of this guide

export class GridAssistantControl implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private root?: Root;

  public init(
    _context: ComponentFramework.Context<IInputs>,
    _notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary,
    container: HTMLDivElement,
  ): void {
    this.root = createRoot(container);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): void {
    const dataset = context.parameters.sampleDataSet; // your dataset property
    // Map the dataset to your row type here.
    const rows = dataset.sortedRecordIds.map((id) => ({
      id,
      name: dataset.records[id].getFormattedValue('name'),
    }));
    this.root?.render(
      React.createElement(
        FluentProvider,
        { theme: webLightTheme },
        React.createElement(AssistantGrid, { rows }),
      ),
    );
  }

  public getOutputs(): IOutputs {
    return {};
  }

  public destroy(): void {
    this.root?.unmount();
  }
}
`,
      },
    ],
    doc: {
      label: 'React controls & platform libraries (Microsoft Learn)',
      url: 'https://learn.microsoft.com/en-us/power-apps/developer/component-framework/react-controls-platform-libraries',
    },
  },
  {
    id: 'power-pages',
    name: 'Power Pages (code site)',
    verdict: 'Works. A Power Pages single-page application is a normal React build that you upload.',
    facts: [
      'Build a Vite React app, then upload the build output with the Power Platform CLI.',
      'Microsoft notes that React controls built on platform libraries do not work in Power Pages. This is a code site, not a control.',
      'Your AI call must go through a server you own. Do not put keys in the page.',
    ],
    files: [
      {
        name: 'terminal',
        note: 'build, then upload the compiled output',
        code: `npm create vite@latest my-site -- --template react-ts
cd my-site
npm install
npm install path/to/fluentui-contrib-react-prompts-0.0.1.tgz
npm install @fluentui/react-components@^9.70.0 @fluentui/react-icons
npm run build
pac pages upload-code-site --rootPath . --compiledPath ./dist --siteName "My site"
`,
      },
      providerFile,
    ],
    doc: {
      label: 'Create and deploy a single-page application in Power Pages (Microsoft Learn)',
      url: 'https://learn.microsoft.com/en-us/power-pages/configure/create-code-sites',
    },
  },
];
