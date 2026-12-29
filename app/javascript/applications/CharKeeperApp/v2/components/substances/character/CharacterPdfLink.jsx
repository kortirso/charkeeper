import { Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize, standalone } from '../../../helpers';

const PDF_PROVIDERS = ['daggerheart', 'dnd5', 'dnd2024', 'pathfinder2', 'dc20', 'cosmere', 'nimble', 'cthulhu7', 'fate'];

export const CharacterPdfLink = (props) => {
  const [locale] = useAppLocale();
  const pdfLocale = () => localize({ en: 'en', ru: 'ru', es: 'es' }, locale());

  return (
    <Show when={!standalone && PDF_PROVIDERS.includes(props.provider)}>
      <a
        class="character-pdf-link"
        onClick={() => props.onClick?.()}
        aria-label={`${props.label || 'PDF'} · ${props.name}`}
        href={`/${pdfLocale()}/characters/${props.id}.pdf?inline=1`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {props.label || 'PDF'}
      </a>
    </Show>
  );
};
