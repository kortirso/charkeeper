import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateDaggerheartFormRequest } from './api';

const TRANSLATION = {
  en: {
    active: 'Active mechanics',
    available: 'Available mechanics'
  },
  ru: {
    active: 'Активные механики',
    available: 'Доступные механики'
  },
  es: {
    active: 'Mecánicas activas',
    available: 'Mecánicas disponibles'
  }
};

export const DaggerheartMechanics = (props) => {
  const [available, setAvailable] = createSignal({});
  const [selected, setSelected] = createSignal({});
  const [saving, setSaving] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  createEffect(() => {
    props.character.id;
    setAvailable(props.character.available_mechanic_items || {});
    setSelected(props.character.selected_mechanic_items || {});
  });

  const updateMechanics = async (payload, reloadCharacter) => {
    if (saving()) return;

    setSaving(true);
    const result = await updateDaggerheartFormRequest(
      appState.accessToken,
      props.character.id,
      payload,
      !reloadCharacter
    );

    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        if (reloadCharacter) await props.onReloadCharacter();
        setSaving(false);
      },
      function() {
        setSaving(false);
      }
    );
  };

  const changeAvailable = (mechanicId, values) => {
    const next = { ...available(), [mechanicId]: values };
    setAvailable(next);
    updateMechanics({ available_mechanic_items: next }, false);
  };

  const changeSelected = (mechanicId, values) => {
    const next = { ...selected(), [mechanicId]: values };
    setSelected(next);
    updateMechanics({ selected_mechanic_items: next }, true);
  };

  const itemOptions = (values) => Object.fromEntries(
    values.items.map((item) => [item.id, {
      label: `${item.title} · T${item.tier}`,
      description: item.description
    }])
  );

  const selectedOptions = (mechanicId, values) => Object.fromEntries(
    values.items
      .filter((item) => (available()[mechanicId] || []).includes(item.id))
      .map((item) => [item.id, `${item.title} · T${item.tier}`])
  );

  const selectedItems = (mechanicId, values) => values.items.filter(
    (item) => (selected()[mechanicId] || []).includes(item.id)
  );

  return (
    <For each={Object.entries(props.character.mechanic_items || {})}>
      {([mechanicId, values]) =>
        <section class="daggerheart-form-section">
          <div class="character-stat-heading">
            <h2>{values.title}</h2>
          </div>
          <div
            class="daggerheart-form-description markdown-content"
            innerHTML={values.description} // eslint-disable-line solid/no-innerhtml
          />
          <Select
            disabled={saving()}
            label={i18n().available}
            options={itemOptions(values)}
            value={available()[mechanicId] || []}
            multiple
            searchable
            onChange={(items) => changeAvailable(mechanicId, items)}
          />
          <Select
            disabled={saving()}
            label={i18n().active}
            options={selectedOptions(mechanicId, values)}
            value={selected()[mechanicId] || []}
            multiple
            onChange={(items) => changeSelected(mechanicId, items)}
          />
          <Show when={selectedItems(mechanicId, values).length > 0}>
            <div class="daggerheart-active-forms">
              <For each={selectedItems(mechanicId, values)}>
                {(item) =>
                  <article>
                    <strong>{item.title}</strong>
                    <div
                      class="markdown-content"
                      innerHTML={item.description} // eslint-disable-line solid/no-innerhtml
                    />
                  </article>
                }
              </For>
            </div>
          </Show>
        </section>
      }
    </For>
  );
};
