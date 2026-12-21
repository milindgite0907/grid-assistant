import * as React from 'react';
import { Badge, Button, Field, Spinner, Textarea } from '@fluentui/react-components';
import {
  ArrowClockwise20Regular, Delete20Regular, PanelRightContract20Regular, Settings20Regular, Sparkle24Regular,
} from '@fluentui/react-icons';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatRequest, ChatResponse } from '../shared/contracts';

export type AssistantTurn = {
  id: number;
  request: ChatRequest;
  response?: ChatResponse;
  error?: string;
};

type Props = {
  dataset: string;
  recordName: string;
  recordPlural: string;
  selectedCount: number;
  turns: readonly AssistantTurn[];
  busy: boolean;
  question: string;
  error: string;
  onQuestionChange: (text: string) => void;
  onAsk: () => void;
  onRetry: () => void;
  onClear: () => void;
  onSettings: () => void;
  onHide: () => void;
};

export function AssistantPanel({
  dataset, recordName, recordPlural, selectedCount, turns, busy, question, error,
  onQuestionChange, onAsk, onRetry, onClear, onSettings, onHide,
}: Props): React.ReactElement {
  const conversation = React.useRef<HTMLDivElement>(null);
  const composer = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [turns]);

  const suggestions = [
    { title: 'Understand this view', question: `Summarize the current ${recordName} view.` },
    { title: 'Focus on your selection', question: `What stands out about the selected ${recordPlural}?`, needsSelection: true },
    { title: 'Spot what needs attention', question: 'What needs attention in this view?' },
  ];

  return (
    <aside className="panel assistant-panel" aria-labelledby="assistant-title">
      <div className="panel-heading assistant-heading">
        <div className="assistant-heading-title">
          <span className="assistant-mark" aria-hidden="true"><Sparkle24Regular /></span>
          <div><p className="eyebrow">CONTEXT-AWARE WORKSPACE</p><h2 id="assistant-title">Ask your grid</h2></div>
        </div>
        <div className="assistant-actions">
          <Button appearance="subtle" size="small" icon={<Settings20Regular />} aria-label="Assistant settings" onClick={onSettings} />
          <Button appearance="subtle" size="small" icon={<PanelRightContract20Regular />} onClick={onHide}>Hide</Button>
        </div>
      </div>
      <div className="context-strip">
        <span className="context-dot" />{dataset} context attached
        <Badge appearance="tint" color="brand">{selectedCount} selected</Badge>
      </div>
      <div className="conversation" role="log" aria-label="Conversation" ref={conversation}>
        {!turns.length && <div className="assistant-empty">
          <h3>Start with your grid</h3>
          <p>Pick a starting point or write your own question.</p>
          <div className="suggestions">
            {suggestions.map((item) => (
              <Button key={item.title} appearance="outline" disabled={busy || (item.needsSelection && selectedCount === 0)}
                onClick={() => { onQuestionChange(item.question); composer.current?.focus(); }}>
                <span><strong>{item.title}</strong><span>{item.question}</span></span>
              </Button>
            ))}
          </div>
        </div>}
        {turns.map((turn) => (
          <article className="turn" key={turn.id}>
            <div className="question">
              <span>YOU</span><p>{turn.request.text}</p>
              {Object.keys(turn.request.parameters).length > 0 && <p className="parameters">
                {Object.entries(turn.request.parameters).map(([name, value]) => `${name}: ${value}`).join(' · ')}
              </p>}
              <small>{turn.request.context.selectedRowCount ?? 0} selected · context captured at send time</small>
            </div>
            {turn.response && <div className="answer">
              <span>ASSISTANT · {turn.response.model}</span>
              <div className="answer-markdown">
                <Markdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={['img']}
                  components={{ a: ({ href, children }) => href
                    ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
                    : <span>{children}</span> }}>{turn.response.answer}</Markdown>
              </div>
              {turn.response.warning && <p className="warning">{turn.response.warning}</p>}
            </div>}
            {turn.error && <div className="answer error"><span>REQUEST FAILED</span><p>{turn.error}</p></div>}
            {!turn.error && !turn.response && <Spinner size="small" label="Waiting for your AI provider" />}
          </article>
        ))}
      </div>
      <form className="composer" onSubmit={(event) => {
        event.preventDefault();
        if (!busy && question.trim()) onAsk();
      }}>
        <Field label="Your question">
          <Textarea ref={composer} value={question} disabled={busy} onChange={(_, value) => onQuestionChange(value.value)}
            resize="vertical" placeholder={`What can you tell me about these ${recordPlural}?`} maxLength={4000} />
        </Field>
        {error && <p role="alert" className="composer-error">{error}</p>}
        <div className="composer-footer">
          <div className="assistant-actions">
            <Button type="button" size="small" appearance="subtle" icon={<ArrowClockwise20Regular />}
              disabled={busy || !turns.at(-1)?.error} onClick={onRetry}>Retry</Button>
            <Button type="button" size="small" appearance="subtle" icon={<Delete20Regular />}
              disabled={busy || !turns.length} onClick={() => { onClear(); composer.current?.focus(); }}>Clear conversation</Button>
          </div>
          <Button type="submit" appearance="primary" disabled={!question.trim() || busy}>{busy ? 'Asking…' : 'Ask assistant'}</Button>
        </div>
        <p className="privacy-note">New questions use current context. Retry uses the failed question's original context.
          No raw rows or conversation history are sent to the provider.</p>
      </form>
    </aside>
  );
}
