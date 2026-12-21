'use client';

import * as React from 'react';
import { SparkleRegular } from '@fluentui/react-icons';
import {
  Button,
  Link,
  Menu,
  MenuDivider,
  MenuGroup,
  MenuGroupHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { defaultPromptLabels, resolveLabels } from '../../labels.js';
import { groupSparksPrompts, validatePrompts } from '../../promptUtils.js';
import type { PromptDefinition, PromptSparksMenuProps } from '../../types.js';
import { usePromptSubmission } from '../../usePromptSubmission.js';
import { PromptGalleryModal } from '../PromptGalleryModal/PromptGalleryModal.js';
import { PromptSubmissionNotice } from '../PromptSubmissionNotice.js';

const useStyles = makeStyles({
  link: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
});

export function PromptSparksMenu(props: PromptSparksMenuProps): JSXElement | null {
  const { prompts, label = 'Prompts', getContext, onSubmit, triggerAppearance = 'button' } = props;
  validatePrompts(prompts);
  const labels = resolveLabels<typeof defaultPromptLabels>(defaultPromptLabels, props.labels);
  const styles = useStyles();
  const { busy, error, errorId, clearError, submit } = usePromptSubmission(props);
  const [menuOpen, setMenuOpen] = React.useState(false);
  React.useEffect(() => {
    if (busy) {
      setMenuOpen(false);
    }
  }, [busy]);
  const [gallery, setGallery] = React.useState<{
    initialPrompt?: PromptDefinition;
  }>();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const wasGalleryOpen = React.useRef(false);
  React.useEffect(() => {
    if (wasGalleryOpen.current && !gallery) {
      triggerRef.current?.focus();
    }
    wasGalleryOpen.current = !!gallery;
  }, [gallery]);
  const groups = Array.from(groupSparksPrompts(prompts));
  const galleryPrompts = prompts.filter((prompt) => !prompt.showInSparks);

  if (!prompts.length) {
    return null;
  }

  return (
    <>
      <Menu
        open={menuOpen && !busy && !gallery}
        positioning={triggerAppearance === 'link' ? 'above-end' : undefined}
        onOpenChange={(_, data) => {
          setMenuOpen(data.open);
          if (data.open) {
            clearError();
          }
        }}
      >
        <MenuTrigger disableButtonEnhancement>
          {triggerAppearance === 'link' ? (
            <Link
              as="button"
              type="button"
              ref={triggerRef}
              className={styles.link}
              disabled={busy || !!gallery}
              aria-busy={busy}
              aria-describedby={error ? errorId : undefined}
            >
              <SparkleRegular aria-hidden="true" />
              {label}
            </Link>
          ) : (
            <Button
              ref={triggerRef}
              icon={<SparkleRegular />}
              disabled={busy || !!gallery}
              aria-busy={busy}
              aria-describedby={error ? errorId : undefined}
            >
              {label}
            </Button>
          )}
        </MenuTrigger>
        <MenuPopover>
          <MenuList>
            {groups.map(([group, entries], index) => (
              <React.Fragment key={group}>
                {index > 0 && <MenuDivider />}
                <MenuGroup>
                  <MenuGroupHeader>{group}</MenuGroupHeader>
                  {entries.map((prompt) => (
                    <MenuItem
                      key={prompt.id}
                      disabled={busy}
                      onClick={() => {
                        setMenuOpen(false);
                        clearError();
                        if (prompt.parameters?.length) {
                          setGallery({ initialPrompt: prompt });
                        } else {
                          void submit(prompt);
                        }
                      }}
                    >
                      {prompt.shortPrompt || prompt.displayPrompt}
                    </MenuItem>
                  ))}
                </MenuGroup>
              </React.Fragment>
            ))}
            {galleryPrompts.length > 0 && (
              <>
                {groups.length > 0 && <MenuDivider />}
                <MenuItem
                  onClick={() => {
                    setMenuOpen(false);
                    setGallery({});
                  }}
                >
                  {labels.galleryMenuItem}
                </MenuItem>
              </>
            )}
          </MenuList>
        </MenuPopover>
      </Menu>
      {error && (
        <PromptSubmissionNotice
          id={errorId}
          title={labels.promptErrorTitle}
          message={error}
          intent="warning"
          dismiss={{
            label: labels.dismissError,
            onClick: () => {
              clearError();
              if (!busy) triggerRef.current?.focus();
            },
          }}
        />
      )}
      <PromptGalleryModal
        open={!!gallery}
        prompts={gallery?.initialPrompt ? [gallery.initialPrompt] : galleryPrompts}
        initialPrompt={gallery?.initialPrompt}
        disabled={busy}
        getContext={getContext}
        onSubmit={onSubmit}
        labels={props.labels}
        onDismiss={() => {
          setGallery(undefined);
        }}
      />
    </>
  );
}

PromptSparksMenu.displayName = 'PromptSparksMenu';
