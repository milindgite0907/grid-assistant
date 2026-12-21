import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { PromptSparksMenu } from '../src/components/PromptSparksMenu/PromptSparksMenu';
import { resolveLabels, defaultPromptLabels } from '../src/labels';
import type { PromptDefinition } from '../src/types';

// Real focus/visibility is covered by browser tests; jsdom has no layout engine.
jest.mock('@fluentui/react-tabster', () => ({
  ...jest.requireActual<typeof import('@fluentui/react-tabster')>('@fluentui/react-tabster'),
  useModalAttributes: () => ({ modalAttributes: {}, triggerAttributes: {} }),
}));

const prompts: PromptDefinition[] = [
  { id: 'quick', displayPrompt: 'Count rows', showInSparks: true },
  { id: 'simple', displayPrompt: 'Describe the grid' },
  {
    id: 'audience',
    displayPrompt: 'Summarize for {Audience}',
    parameters: [{ name: 'Audience', label: 'Audience', required: true }],
  },
];

const french = {
  galleryMenuItem: 'Galerie de prompts…',
  galleryTitle: 'Galerie de prompts',
  searchPrompts: 'Rechercher des prompts',
  promptPreview: 'Aperçu du prompt',
  previewHint: 'Sélectionnez un prompt',
  availablePrompts: 'Prompts disponibles',
  noResults: 'Aucun prompt trouvé.',
  parameterSummary: (parameters: number, required: number) =>
    `${parameters} paramètre(s), ${required} requis`,
  ready: 'Prêt à l’emploi',
  parametersDialog: 'Paramètres du prompt',
  send: 'Envoyer',
  close: 'Fermer',
  sendFailed: 'Envoi impossible.',
  promptCount: (count: number) => `${count} résultat(s)`,
  promptErrorTitle: 'Vérifiez votre prompt',
};

function provider(children: React.ReactNode) {
  return <FluentProvider theme={webLightTheme}>{children}</FluentProvider>;
}

describe('prompt labels', () => {
  it('translates the menu, the gallery, and its parameter form', async () => {
    const user = userEvent.setup();
    render(
      provider(
        <PromptSparksMenu label="Invites" prompts={prompts} onSubmit={jest.fn()} labels={french} />,
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Invites' }));
    await user.click(screen.getByRole('menuitem', { name: 'Galerie de prompts…' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Galerie de prompts')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Rechercher des prompts' })).toBeTruthy();
    expect(screen.getByLabelText('Aperçu du prompt').textContent).toBe('Sélectionnez un prompt');
    expect(screen.getByLabelText('Prompts disponibles')).toBeTruthy();
    expect(screen.getByText('Prêt à l’emploi')).toBeTruthy();
    expect(screen.getByText('2 résultat(s)')).toBeTruthy();
    expect(screen.getByText('1 paramètre(s), 1 requis')).toBeTruthy();
    await user.type(screen.getByRole('textbox', { name: 'Rechercher des prompts' }), 'zzz');
    expect(screen.getByText('Aucun prompt trouvé.')).toBeTruthy();
    await user.clear(screen.getByRole('textbox', { name: 'Rechercher des prompts' }));
    await user.click(screen.getByRole('button', { name: 'Summarize for {Audience}' }));
    expect(await screen.findByLabelText('Paramètres du prompt')).toBeTruthy();
    expect(screen.getByText('Envoyer').hasAttribute('disabled')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('uses the translated fallback only when the rejection has no message', async () => {
    const user = userEvent.setup();
    const onSubmit = jest
      .fn()
      .mockRejectedValueOnce('no message')
      .mockRejectedValueOnce(new Error('Assistant unavailable'));
    render(
      provider(
        <PromptSparksMenu
          prompts={prompts}
          onSubmit={onSubmit}
          labels={{ sendFailed: french.sendFailed, promptErrorTitle: french.promptErrorTitle }}
        />,
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Prompts' }));
    await user.click(screen.getByRole('menuitem', { name: 'Count rows' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(french.promptErrorTitle);
    expect(alert.textContent).toContain('Envoi impossible.');
    await user.click(screen.getByRole('button', { name: 'Prompts' }));
    await user.click(screen.getByRole('menuitem', { name: 'Count rows' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Assistant unavailable'),
    );
  });

  it('keeps English for entries that are missing or undefined', () => {
    const resolved = resolveLabels(defaultPromptLabels, { send: undefined, close: 'Fermer' });
    expect(resolved.send).toBe('Send Prompt');
    expect(resolved.close).toBe('Fermer');
    expect(resolved.parameterSummary(2, 1)).toBe('2 parameter(s), 1 required');
  });
});
