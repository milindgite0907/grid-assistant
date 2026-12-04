import * as React from 'react';
import { Button, Field, Spinner, Textarea } from '@fluentui/react-components';
import type { PromptSubmission } from '@fluentui-contrib/react-prompts';
import { toPromptContext } from './gridContext';
import type { GridState } from './gridContext';
import type { Turn } from './useAssistant';

type Props = {
  grid: GridState;
  turns: Turn[];
  busy: boolean;
  send: (request: PromptSubmission) => Promise<void>;
  /** Set to false to show answers only, for example when users ask through the prompt menu. */
  showQuestionBox?: boolean;
};

/** Shows the conversation, with an optional free-text box. Style and place it however your app needs. */
export function AskPanel({ grid, turns, busy, send, showQuestionBox = true }: Props) {
  const [question, setQuestion] = React.useState('');
  return (
    <section aria-label="Assistant answers">
      <div aria-live="polite" aria-busy={busy}>
        {turns.map((turn) => (
          <article key={turn.id}>
            <p>
              <strong>You:</strong> {turn.request.text}
              {Object.values(turn.request.parameters).length > 0 &&
                ` (${Object.values(turn.request.parameters).join(', ')})`}
            </p>
            {turn.answer && (
              <p>
                <strong>Assistant:</strong> {turn.answer}
              </p>
            )}
            {turn.error && <p role="alert">{turn.error}</p>}
            {!turn.answer && !turn.error && <Spinner size="tiny" label="Waiting for the answer" />}
          </article>
        ))}
      </div>
      {showQuestionBox && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const text = question.trim();
            if (!text) return;
            // A free-text question carries the same context as a prompt from the menu.
            send({ promptId: 'custom', text, parameters: {}, context: toPromptContext(grid) })
              .then(() => setQuestion(''))
              .catch(() => undefined); // The error is already shown in the conversation.
          }}
        >
          <Field label="Your question">
            <Textarea
              value={question}
              disabled={busy}
              onChange={(_, data) => setQuestion(data.value)}
            />
          </Field>
          <Button type="submit" appearance="primary" disabled={busy || !question.trim()}>
            Ask
          </Button>
        </form>
      )}
    </section>
  );
}
