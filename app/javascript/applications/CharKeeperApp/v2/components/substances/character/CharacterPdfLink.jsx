import { Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const PDF_PROVIDERS = ['daggerheart', 'dnd5', 'dnd2024', 'pathfinder2', 'dc20', 'cosmere'];

export const CharacterPdfLink = (props) => {
  const [locale] = useAppLocale();
  const pdfLocale = () => localize({ en: 'en', ru: 'ru', es: 'es' }, locale());

  return (
    <Show when={!window.__TAURI_INTERNALS__ && PDF_PROVIDERS.includes(props.provider)}>
      <a
        class="character-pdf-link"
        aria-label={`PDF · ${props.name}`}
        href={`/${pdfLocale()}/characters/${props.id}.pdf?inline=1`}
        target="_blank"
        rel="noopener noreferrer"
      >
        PDF
      </a>
    </Show>
  );
};
