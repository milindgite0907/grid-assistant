'use client';

import * as React from 'react';
import {
  ChevronRight20Regular,
  Edit20Regular,
  SearchRegular,
  Send20Regular,
  Sparkle24Regular,
} from '@fluentui/react-icons';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Text,
  mergeClasses,
  useFluent,
  useId,
} from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { defaultPromptLabels, resolveLabels } from '../../labels.js';
import {
  formatPromptPreview,
  getParameterValues,
  hasRequiredParameters,
  searchPrompts,
  validatePrompts,
} from '../../promptUtils.js';
import type { PromptContext, PromptDefinition, PromptGalleryModalProps } from '../../types.js';
import { usePromptSubmission } from '../../usePromptSubmission.js';
import { usePromptDialogStyles } from '../PromptDialog.styles.js';
import { PromptSubmissionNotice } from '../PromptSubmissionNotice.js';
import { useGalleryStyles } from './PromptGalleryModal.styles.js';

type GalleryProps = PromptGalleryModalProps & {
  initialPrompt?: PromptDefinition;
};

/**
 * Searchable prompt library. Prompts are supplied by the caller; this component
 * does not fetch data or connect to an assistant.
 */
export function PromptGalleryModal(props: GalleryProps): JSXElement | null {
  return props.open ? <GallerySession {...props} /> : null;
}

function GallerySession(props: GalleryProps): JSXElement {
  const { prompts, onDismiss, getContext, initialPrompt } = props;
  validatePrompts(prompts);
  const labels = resolveLabels<typeof defaultPromptLabels>(defaultPromptLabels, props.labels);
  const styles = useGalleryStyles();
  const dialogStyles = usePromptDialogStyles();
  const { targetDocument } = useFluent();
  const targetWindow = targetDocument?.defaultView;
  const timer = React.useRef<number | undefined>(undefined);
  const initialOpened = React.useRef(false);
  const previewId = useId('prompt-preview');
  const formId = useId('prompt-parameters');
  const promptKindId = useId('prompt-kind');
  const [search, setSearch] = React.useState('');
  // Keep popovers inside the dialog's focus boundary, outside the scrolling body.
  const [surface, setSurface] = React.useState<HTMLDivElement | null>(null);
  const [preview, setPreview] = React.useState<PromptDefinition>();
  const [selection, setSelection] = React.useState<{
    prompt: PromptDefinition;
    context?: PromptContext;
  }>();
  const [edits, setEdits] = React.useState<Record<string, string>>({});
  const [contextError, setContextError] = React.useState<string>();
  const { busy, error, errorId, clearError, submit } = usePromptSubmission(props);

  const clearTimer = React.useCallback(() => {
    if (timer.current !== undefined) {
      targetWindow?.clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, [targetWindow]);
  React.useEffect(() => clearTimer, [clearTimer]);

  const activate = (prompt: PromptDefinition): void => {
    if (busy) {
      return;
    }
    clearTimer();
    clearError();
    setContextError(undefined);
    if (!prompt.parameters?.length) {
      void submit(prompt).then((success) => {
        if (success) {
          onDismiss();
        }
      });
      return;
    }
    try {
      const context = getContext?.();
      setSelection({ prompt, context });
      setEdits({});
      setPreview(prompt);
    } catch (reason) {
      setSelection(undefined);
      setContextError(
        reason instanceof Error && reason.message ? reason.message : labels.contextFailed,
      );
    }
  };

  React.useEffect(() => {
    if (initialPrompt && !busy && !initialOpened.current) {
      initialOpened.current = true;
      activate(initialPrompt);
    }
  });

  const schedulePreview = (prompt: PromptDefinition): void => {
    clearTimer();
    if (!busy) {
      timer.current = targetWindow?.setTimeout(() => {
        timer.current = undefined;
        setPreview(prompt);
      }, 300);
    }
  };

  const displayedPrompt = preview ?? selection?.prompt;
  const values = selection ? getParameterValues(selection.prompt, selection.context, edits) : {};
  const displayedValues = displayedPrompt?.id === selection?.prompt.id ? values : {};
  const message = contextError ?? error;
  const visiblePrompts = searchPrompts(prompts, search);

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !busy) {
          onDismiss();
        }
      }}
    >
      <DialogSurface
        ref={setSurface}
        className={mergeClasses(dialogStyles.surface, styles.surface)}
        aria-busy={busy}
      >
        <DialogBody className={mergeClasses(dialogStyles.body, styles.body)}>
          <DialogTitle className={dialogStyles.title} aria-label={labels.galleryTitle}>
            <span className={dialogStyles.titleContent}>
              <span className={dialogStyles.titleIcon} aria-hidden="true">
                <Sparkle24Regular />
              </span>
              <span className={styles.titleCopy}>
                <Text size={500} weight="semibold">
                  {labels.galleryTitle}
                </Text>
                <Text size={200} weight="regular" className={styles.hint}>
                  {labels.galleryDescription}
                </Text>
              </span>
            </span>
          </DialogTitle>
          <DialogContent className={styles.content}>
            <div className={styles.toolbar}>
              <Field label={labels.searchPrompts} className={styles.search}>
                <Input
                  contentBefore={<SearchRegular />}
                  value={search}
                  disabled={busy}
                  onChange={(_, data) => {
                    clearTimer();
                    setSearch(data.value);
                    setPreview(undefined);
                    setSelection(undefined);
                    setEdits({});
                    clearError();
                    setContextError(undefined);
                  }}
                />
              </Field>
              <Badge role="status" appearance="tint" color="brand" className={styles.count}>
                {labels.promptCount(visiblePrompts.length)}
              </Badge>
            </div>
            <div
              id={previewId}
              className={styles.preview}
              role="status"
              aria-label={labels.promptPreview}
            >
              {displayedPrompt
                ? formatPromptPreview(displayedPrompt, displayedValues)
                : labels.previewHint}
            </div>
            {message && (
              <PromptSubmissionNotice
                id={errorId}
                title={labels.promptErrorTitle}
                message={message}
                intent="error"
              />
            )}
            <div className={styles.grid} aria-label={labels.availablePrompts}>
              {visiblePrompts.length === 0 && (
                <div className={styles.empty}>
                  <SearchRegular aria-hidden="true" />
                  <Text>{labels.noResults}</Text>
                </div>
              )}
              {visiblePrompts.map((prompt, index) => {
                const parameterized = !!prompt.parameters?.length;
                const selected = selection?.prompt.id === prompt.id;
                const kindId = `${promptKindId}-${index}`;
                const requiredCount = (prompt.parameters ?? []).filter(
                  (parameter) => parameter.required,
                ).length;
                const trigger = (
                  <Button
                    appearance="transparent"
                    className={styles.cardButton}
                    disabled={busy}
                    aria-label={prompt.displayPrompt}
                    aria-describedby={selected && message ? `${kindId} ${errorId}` : kindId}
                    onFocus={() => {
                      clearTimer();
                      setPreview(prompt);
                    }}
                    onBlur={() => {
                      clearTimer();
                      setPreview(undefined);
                    }}
                    onClick={() => activate(prompt)}
                  >
                    <span className={styles.cardHeader}>
                      <span className={styles.cardIcon} aria-hidden="true">
                        {parameterized ? <Edit20Regular /> : <Sparkle24Regular />}
                      </span>
                      <Badge
                        id={kindId}
                        appearance="tint"
                        color={parameterized ? 'informative' : 'brand'}
                      >
                        {parameterized ? labels.parametersDialog : labels.ready}
                      </Badge>
                    </span>
                    <Text className={styles.cardText} weight="semibold">
                      {prompt.shortPrompt || prompt.displayPrompt}
                    </Text>
                    {prompt.shortPrompt && prompt.shortPrompt !== prompt.displayPrompt && (
                      <Text className={styles.cardText}>{prompt.displayPrompt}</Text>
                    )}
                    <span className={styles.cardFooter}>
                      {parameterized && (
                        <Text size={200}>
                          {labels.parameterSummary(prompt.parameters?.length ?? 0, requiredCount)}
                        </Text>
                      )}
                      {parameterized ? (
                        <ChevronRight20Regular className={styles.cardAction} aria-hidden="true" />
                      ) : (
                        <Send20Regular className={styles.cardAction} aria-hidden="true" />
                      )}
                    </span>
                  </Button>
                );
                return (
                  <Card
                    key={prompt.id}
                    className={mergeClasses(styles.card, busy && styles.disabled)}
                    onMouseEnter={() => schedulePreview(prompt)}
                    onMouseLeave={() => {
                      clearTimer();
                      setPreview(undefined);
                    }}
                  >
                    {parameterized ? (
                      <Popover
                        open={parameterized && selected}
                        mountNode={surface}
                        positioning="below-start"
                        onOpenChange={(_, data) => {
                          if (!data.open && !busy) {
                            setSelection(undefined);
                            setEdits({});
                          }
                        }}
                      >
                        <PopoverTrigger disableButtonEnhancement>{trigger}</PopoverTrigger>
                        <PopoverSurface aria-label={labels.parametersDialog}>
                          {selected && (
                            <form
                              className={styles.form}
                              aria-labelledby={formId}
                              aria-busy={busy}
                              onSubmit={(event) => {
                                event.preventDefault();
                                if (!busy && hasRequiredParameters(prompt, values)) {
                                  void submit(prompt, edits).then((success) => {
                                    if (success) {
                                      onDismiss();
                                    }
                                  });
                                }
                              }}
                            >
                              <Text id={formId} weight="semibold">
                                {prompt.shortPrompt || prompt.displayPrompt}
                              </Text>
                              {prompt.parameters?.map((parameter) => (
                                <Field
                                  key={parameter.name}
                                  label={parameter.label}
                                  required={parameter.required}
                                >
                                  <Input
                                    value={values[parameter.name] ?? ''}
                                    placeholder={parameter.placeholder}
                                    disabled={busy}
                                    onChange={(_, data) =>
                                      setEdits((previous) => ({
                                        ...previous,
                                        [parameter.name]: data.value,
                                      }))
                                    }
                                  />
                                </Field>
                              ))}
                              {message && <Text className={styles.error}>{message}</Text>}
                              <Button
                                appearance="primary"
                                type="submit"
                                disabled={busy || !hasRequiredParameters(prompt, values)}
                              >
                                {labels.send}
                              </Button>
                            </form>
                          )}
                        </PopoverSurface>
                      </Popover>
                    ) : (
                      trigger
                    )}
                  </Card>
                );
              })}
            </div>
          </DialogContent>
          <DialogActions className={dialogStyles.actions}>
            <Button disabled={busy} onClick={onDismiss}>
              {labels.close}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

PromptGalleryModal.displayName = 'PromptGalleryModal';
