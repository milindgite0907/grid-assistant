import * as React from 'react';
import { Button } from '@fluentui/react-components';
import { ChatRegular } from '@fluentui/react-icons';
import { PromptGalleryModal } from '@fluentui-contrib/react-prompts';
import type {
  PromptDefinition,
  PromptLabels,
  PromptSubmission,
} from '@fluentui-contrib/react-prompts';
import { toPromptContext } from './gridContext';
import type { GridState } from './gridContext';

// Gallery prompts can ask the user for values. {Audience} becomes a form field.
const prompts: PromptDefinition[] = [
  {
    id: 'audience-summary',
    displayPrompt: 'Summarize the current view for {Audience}.',
    shortPrompt: 'Audience summary',
    parameters: [
      {
        name: 'Audience',
        label: 'Audience',
        placeholder: 'For example, Support leadership',
        required: true,
      },
    ],
  },
  {
    id: 'follow-up',
    displayPrompt: 'Suggest follow-up actions for {Team}.',
    shortPrompt: 'Follow-up actions',
    parameters: [
      { name: 'Team', label: 'Team', required: true },
      { name: 'Focus', label: 'Optional focus', placeholder: 'For example, blocked items' },
    ],
  },
  { id: 'compare', displayPrompt: 'Compare the selected rows with the whole view.' },
];

type Props = {
  grid: GridState;
  onAsk: (request: PromptSubmission) => Promise<void> | void;
  disabled?: boolean;
  labels?: Partial<PromptLabels>;
};

/** A button that opens a searchable gallery of prompts, with a form for the ones that need input. */
export function PromptGalleryButton({ grid, onAsk, disabled, labels }: Props) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button icon={<ChatRegular />} disabled={disabled} onClick={() => setOpen(true)}>
        {labels?.galleryTitle ?? 'Prompt gallery'}
      </Button>
      <PromptGalleryModal
        open={open}
        prompts={prompts}
        labels={labels}
        getContext={() => toPromptContext(grid)}
        onSubmit={onAsk}
        onDismiss={() => setOpen(false)}
      />
    </>
  );
}
