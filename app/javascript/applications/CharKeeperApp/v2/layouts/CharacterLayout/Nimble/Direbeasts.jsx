import { createMemo, Show } from 'solid-js';

import { SectionHeading, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, translate, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    title: 'Direbeast form',
    active: 'Active form',
    natural: 'Natural form'
  },
  ru: {
    title: 'Форма лютозверя',
    active: 'Активная форма',
    natural: 'Естественная форма'
  },
  es: {
    title: 'Forma de Bestia temible',
    active: 'Forma activa',
    natural: 'Forma natural'
  }
};

export const NimbleDirebeasts = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const active = () => props.character.direbeast_form || 'natural';
  const forms = createMemo(() => translate(props.character.direbeast_forms, locale()));
  const choices = createMemo(() => ({ natural: i18n().natural, ...forms() }));

  const saveChanges = async (value) => {
    const payload = { direbeast_form: value === 'natural' ? null : value };
    const result = await updateCharacterAttributesRequest(appState.accessToken, props.character.provider, props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
      }
    );
  };

  return (
    <section class="character-stat-section">
      <SectionHeading title={i18n().title} variant="stat" />
      <Select
        label={i18n().active}
        options={choices()}
        value={active()}
        onChange={saveChanges}
      />
      <Show when={active() !== 'natural' && props.character.direbeast_forms[active()].description}>
        {(value) =>
          <p class="markdown-content" innerHTML={value()} /> /* eslint-disable-line solid/no-innerhtml */
        }
      </Show>
    </section>
  );
};
