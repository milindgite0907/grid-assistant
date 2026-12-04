import type { PromptLabels, RowSummaryLabels } from '@fluentui-contrib/react-prompts';

// Pass only the strings you want to change. Anything you leave out keeps its English default.
export const rowSummaryLabels: Partial<RowSummaryLabels> = {
  copy: 'Copier',
  refresh: 'Actualiser',
  goodSummary: 'Bon résumé',
  poorSummary: 'Mauvais résumé',
  generating: 'Génération du résumé',
  copied: 'Résumé copié.',
  disclaimer: (model) => `Généré par IA${model ? ` (${model})` : ''}. Vérifiez les informations.`,
  summaryFor: (title) => `Résumé : ${title}`,
};

export const promptLabels: Partial<PromptLabels> = {
  galleryMenuItem: 'Galerie de prompts…',
  galleryTitle: 'Galerie de prompts',
  searchPrompts: 'Rechercher des prompts',
  previewHint: 'Survolez ou sélectionnez un prompt',
  noResults: 'Aucun prompt trouvé.',
  send: 'Envoyer',
  close: 'Fermer',
};
