import { createEffect, createMemo, createSignal, onCleanup, Show } from 'solid-js';

import { CharacterPdfLink } from './CharacterPdfLink';
import { Dots } from '../../../assets';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    actions: 'Character actions',
    openPdf: 'Open PDF',
    delete: 'Delete'
  },
  ru: {
    actions: 'Действия с персонажем',
    openPdf: 'Открыть PDF',
    delete: 'Удалить'
  },
  es: {
    actions: 'Acciones del personaje',
    openPdf: 'Abrir PDF',
    delete: 'Eliminar'
  }
};

export const CharacterListActions = (props) => {
  const [open, setOpen] = createSignal(false);
  const [above, setAbove] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  let root;
  let trigger;

  const toggle = () => {
    setAbove(trigger.getBoundingClientRect().top > window.innerHeight / 2);
    setOpen(!open());
  };

  const close = () => {
    setOpen(false);
    trigger.focus();
  };

  const onDelete = () => {
    close();
    props.onDelete(props.character);
  };

  createEffect(() => {
    if (!open()) return;

    const closeOutside = (event) => {
      if (!root.contains(event.target)) setOpen(false);
    };

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    onCleanup(() => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    });
  });

  return (
    <div
      ref={root}
      class="character-list-actions"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => { if (open() && event.key === 'Escape') close(); }}
    >
      <button
        ref={trigger}
        type="button"
        class="character-actions-trigger"
        aria-label={`${i18n().actions} · ${props.character.name}`}
        aria-expanded={open()}
        title={i18n().actions}
        onClick={toggle}
      >
        <Dots />
      </button>
      <Show when={open()}>
        <div class="character-actions-dropdown" classList={{ above: above() }}>
          <CharacterPdfLink
            id={props.character.id}
            provider={props.character.provider}
            name={props.character.name}
            label={i18n().openPdf}
            onClick={close}
          />
          <button type="button" class="character-list-delete" disabled={props.deleting} onClick={onDelete}>
            {i18n().delete}
          </button>
        </div>
      </Show>
    </div>
  );
};
