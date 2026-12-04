import * as React from 'react';
import type { PromptSubmission } from '@fluentui-contrib/react-prompts';

export type Turn = {
  id: number;
  request: PromptSubmission;
  answer?: string;
  error?: string;
};

/**
 * Keeps the conversation and sends each question to YOUR backend. The prompt menu, the gallery, and
 * the ask box all call `send`, so every answer lands in one place. Each question is independent:
 * earlier turns are shown here but are not sent as history.
 */
export function useAssistant(ask: (request: PromptSubmission) => Promise<string>) {
  const [turns, setTurns] = React.useState<Turn[]>([]);
  const [busy, setBusy] = React.useState(false);
  const nextId = React.useRef(0);

  const send = React.useCallback(
    async (request: PromptSubmission): Promise<void> => {
      const id = ++nextId.current;
      setBusy(true);
      setTurns((current) => [...current, { id, request }]);
      try {
        const answer = await ask(request);
        setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, answer } : turn)));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The assistant request failed.';
        setTurns((current) =>
          current.map((turn) => (turn.id === id ? { ...turn, error: message } : turn)),
        );
        // Rethrow so the prompt menu or gallery that sent it can show the error too.
        throw error;
      } finally {
        setBusy(false);
      }
    },
    [ask],
  );

  return { turns, busy, send };
}
