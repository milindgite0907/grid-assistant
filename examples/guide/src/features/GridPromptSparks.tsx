import { PromptSparksMenu } from '@fluentui-contrib/react-prompts';
import type {
  PromptDefinition,
  PromptLabels,
  PromptSubmission,
} from '@fluentui-contrib/react-prompts';
import { toPromptContext } from './gridContext';
import type { GridState } from './gridContext';

// Edit these. Each one is a ready-to-send question. `showInSparks` puts it in the menu.
const prompts: PromptDefinition[] = [
  {
    id: 'summarize-selection',
    displayPrompt: 'Summarize the selected rows.',
    shortPrompt: 'Summarize selection',
    showInSparks: true,
    sparksGroup: 'Selection',
  },
  {
    id: 'explain-view',
    displayPrompt: 'Explain the active filters and sort order.',
    shortPrompt: 'Explain this view',
    showInSparks: true,
    sparksGroup: 'Current view',
  },
  {
    id: 'attention',
    displayPrompt: 'What needs attention in this view?',
    shortPrompt: 'What needs attention?',
    showInSparks: true,
    sparksGroup: 'Current view',
  },
];

type Props = {
  grid: GridState;
  /** Receives the prompt and the grid context. Send it to your backend (see useAssistant.ts). */
  onAsk: (request: PromptSubmission) => Promise<void> | void;
  disabled?: boolean;
  labels?: Partial<PromptLabels>;
};

/** A toolbar button. Choosing a prompt sends it together with the grid's current selection and filters. */
export function GridPromptSparks({ grid, onAsk, disabled, labels }: Props) {
  return (
    <PromptSparksMenu
      label="Prompt sparks"
      prompts={prompts}
      disabled={disabled}
      labels={labels}
      // Called when the menu opens and again on submit, so it always sees the latest grid state.
      getContext={() => toPromptContext(grid)}
      onSubmit={onAsk}
    />
  );
}
