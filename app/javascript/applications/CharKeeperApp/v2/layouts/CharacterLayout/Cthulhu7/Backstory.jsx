import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const BACKSTORY_FIELDS = [
  'description',
  'ideology',
  'people',
  'locations',
  'treasure',
  'traits',
  'scars',
  'phobias',
  'tomes',
  'strange'
];

const TRANSLATION = {
  en: {
    backstory: 'Backstory',
    cancel: 'Cancel',
    description: 'Personal description',
    edit: 'Edit',
    ideology: 'Ideology and beliefs',
    locations: 'Meaningful locations',
    people: 'Significant people',
    phobias: 'Phobias and manias',
    save: 'Save',
    scars: 'Injuries and scars',
    strange: 'Encounters with strange entities',
    tomes: 'Arcane tomes, spells and artifacts',
    traits: 'Traits',
    treasure: 'Treasured possessions'
  },
  ru: {
    backstory: 'Биография',
    cancel: 'Отмена',
    description: 'Описание',
    edit: 'Изменить',
    ideology: 'Идеалы и принципы',
    locations: 'Важные места',
    people: 'Значимые люди',
    phobias: 'Фобии и мании',
    save: 'Сохранить',
    scars: 'Травмы и шрамы',
    strange: 'Встречи со сверхъестественным',
    tomes: 'Магические книги, заклинания и артефакты',
    traits: 'Черты',
    treasure: 'Ценное имущество'
  },
  es: {
    backstory: 'Trasfondo',
    cancel: 'Cancelar',
    description: 'Descripción personal',
    edit: 'Editar',
    ideology: 'Ideología y creencias',
    locations: 'Lugares significativos',
    people: 'Allegados',
    phobias: 'Fobias y manías',
    save: 'Guardar',
    scars: 'Heridas y cicatrices',
    strange: 'Encuentros con entidades extrañas',
    tomes: 'Tomos arcanos, hechizos y artefactos',
    traits: 'Rasgos',
    treasure: 'Posesiones preciadas'
  }
};

export const Cthulhu7Backstory = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [backstory, setBackstory] = createSignal({});

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const reset = () => setBackstory(Object.fromEntries(
    BACKSTORY_FIELDS.map((field) => [field, props.character[field] || ''])
  ));

  createEffect(() => {
    props.character.id;
    if (!editing()) reset();
  });

  const cancelEditing = () => batch(() => {
    reset();
    setEditing(false);
  });

  const saveChanges = async () => {
    setPending(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      'cthulhu7',
      props.character.id,
      backstory()
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        setEditing(false);
      }
    );
    setPending(false);
  };

  return (
    <section class="character-stat-section cthulhu-backstory-section">
      <div class="character-stat-heading">
        <div><h2>{i18n().backstory}</h2></div>
        <Show
          when={editing()}
          fallback={<Button size="small" variant="ghost" onClick={() => setEditing(true)}>{i18n().edit}</Button>}
        >
          <div class="character-stat-edit-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={cancelEditing}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={saveChanges}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
      <Show
        when={editing()}
        fallback={
          <div class="character-details-grid">
            <For each={BACKSTORY_FIELDS}>
              {(field) =>
                <article class="character-detail-card">
                  <span>{i18n()[field]}</span>
                  <p>{backstory()[field] || '—'}</p>
                </article>
              }
            </For>
          </div>
        }
      >
        <div class="character-details-grid">
          <For each={BACKSTORY_FIELDS}>
            {(field) =>
              <div class="character-detail-editor">
                <TextArea
                  label={i18n()[field]}
                  maxlength="200"
                  rows="3"
                  value={backstory()[field]}
                  onInput={(value) => setBackstory({ ...backstory(), [field]: value })}
                />
              </div>
            }
          </For>
        </div>
      </Show>
    </section>
  );
};
