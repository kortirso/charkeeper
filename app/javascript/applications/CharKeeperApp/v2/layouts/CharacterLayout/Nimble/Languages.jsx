import { createMemo, createSignal } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    languages: 'Known languages',
    custom: 'Custom language',
    add: 'Add language'
  },
  ru: {
    languages: 'Известные языки',
    custom: 'Свой язык',
    add: 'Добавить язык'
  },
  es: {
    languages: 'Idiomas conocidos',
    custom: 'Idioma personalizado',
    add: 'Añadir idioma'
  }
};

export const NimbleLanguages = (props) => {
  const [custom, setCustom] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const known = () => props.character.languages || [];
  const languages = createMemo(() => ({
    ...Object.fromEntries(known().map((slug) => [slug, slug])),
    ...Object.fromEntries(Object.entries(config.languages).map(([slug, value]) => [slug, localize(value.name, locale())]))
  }));
  const customLanguage = () => custom().trim();
  const canAdd = () => customLanguage() && !Object.hasOwn(languages(), customLanguage());

  const save = async (values, clearCustom = false) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await updateCharacterAttributesRequest(appState.accessToken, 'nimble', props.character.id, { languages: values });
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          props.onReplaceCharacter(result.character);
          if (clearCustom) setCustom('');
        }
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div class="leveling-dependent-fields">
      <Select
        multiple
        searchable
        label={i18n().languages}
        options={languages()}
        value={known()}
        disabled={pending()}
        onChange={save}
      />
      <Input label={i18n().custom} value={custom()} disabled={pending()} onInput={setCustom} />
      <Button variant="secondary" disabled={pending() || !canAdd()} onClick={() => save([...known(), customLanguage()], true)}>
        {i18n().add}
      </Button>
    </div>
  );
};
