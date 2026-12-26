import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Select, SectionHeading } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { fetchConditionsRequest, updateConditionsRequest } from './api';
import { ConditionCard } from './ConditionCard';

const TRANSLATION = {
  en: {
    add: 'Add condition',
    cancel: 'Cancel',
    choose: 'Choose a condition',
    empty: 'No conditions.',
    noAvailable: 'All conditions are already selected.',
    save: 'Add',
    search: 'Search conditions',
    title: 'Conditions'
  },
  ru: {
    add: 'Добавить состояние',
    cancel: 'Отмена',
    choose: 'Выберите состояние',
    empty: 'Состояний нет.',
    noAvailable: 'Все состояния уже выбраны.',
    save: 'Добавить',
    search: 'Поиск состояния',
    title: 'Состояния'
  },
  es: {
    add: 'Añadir condición',
    cancel: 'Cancelar',
    choose: 'Elige una condición',
    empty: 'No hay condiciones.',
    noAvailable: 'Todas las condiciones ya están seleccionadas.',
    save: 'Añadir',
    search: 'Buscar condiciones',
    title: 'Condiciones'
  }
};

export const Conditions = (props) => {
  const [conditions, setConditions] = createSignal(undefined);
  const [editing, setEditing] = createSignal(false);
  const [selectedSlug, setSelectedSlug] = createSignal();
  const [saving, setSaving] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const field = () => props.field || 'conditions_v2';
  const rawSelected = () => props.character[field()];
  const arrayPayload = () => Array.isArray(rawSelected());

  const selectedConditions = createMemo(() => arrayPayload()
    ? Object.fromEntries((rawSelected() || []).map((slug) => [slug, 1]))
    : (rawSelected() || {}));

  const visibleConditions = createMemo(() => {
    const entries = Object.entries(selectedConditions());
    if (props.character.provider !== 'dc20') return entries;

    return entries.filter(([slug]) => conditions()?.[slug]);
  });

  const availableConditions = createMemo(() => {
    const config = conditions();
    if (!config) return {};

    const selectedSlugs = new Set(Object.keys(selectedConditions()));
    const immune = props.character.condition_immunities || [];
    return Object.fromEntries(Object.entries(config)
      .filter(([slug]) => !immune.includes(slug))
      .filter(([slug, values]) => values.selectable !== false && !selectedSlugs.has(slug))
      .sort(([, first], [, second]) => first.name.localeCompare(second.name))
      .map(([slug, values]) => [slug, { label: values.name, description: values.description }]));
  });

  createEffect(() => {
    if (conditions()) return;

    fetchConditionsRequest(appState.accessToken, props.character.provider).then((result) => {
      if (result.conditions) setConditions(result.conditions);
    });
  });

  const closeForm = () => batch(() => {
    setEditing(false);
    setSelectedSlug();
  });

  const payloadFor = (values) => ({
    [field()]: arrayPayload() ? Object.keys(values) : values
  });

  const updateConditions = async (values, onSuccess) => {
    if (saving()) return;

    setSaving(true);
    const result = await updateConditionsRequest(
      appState.accessToken,
      props.character.provider,
      props.character.id,
      payloadFor(values)
    );

    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        onSuccess?.();
        await props.onReloadCharacter?.();
        setSaving(false);
      },
      function() {
        setSaving(false);
      }
    );
  };

  const addCondition = () => {
    if (!selectedSlug()) return;

    updateConditions({ ...selectedConditions(), [selectedSlug()]: 1 }, closeForm);
  };

  const changeCondition = (slug, amount) => {
    const value = Number(selectedConditions()[slug]) + amount;
    if (!hasValue(slug) || value < 1) return;

    updateConditions({ ...selectedConditions(), [slug]: value });
  };

  const removeCondition = (slug) => updateConditions(
    Object.fromEntries(Object.entries(selectedConditions()).filter(([currentSlug]) => currentSlug !== slug))
  );

  const hasValue = (slug) => Boolean(conditions()?.[slug]?.value) && !arrayPayload();
  const conditionName = (slug) => conditions()?.[slug]?.name || slug;

  return (
    <section class="conditions">
      <SectionHeading title={i18n().title} variant="stat">
        <Show when={!editing() && Object.keys(availableConditions()).length > 0}>
          <Button size="small" variant="secondary" onClick={() => setEditing(true)}>{i18n().add}</Button>
        </Show>
      </SectionHeading>

      <Show when={editing()}>
        <div class="inset-panel">
          <Select
            options={availableConditions()}
            value={selectedSlug()}
            placeholder={i18n().choose}
            searchPlaceholder={i18n().search}
            emptyText={i18n().noAvailable}
            searchable
            onChange={setSelectedSlug}
          />
          <Show when={selectedSlug() && conditions()?.[selectedSlug()]?.description}>
            <div
              class="condition-description markdown-content"
              innerHTML={conditions()[selectedSlug()].description} // eslint-disable-line solid/no-innerhtml
            />
          </Show>
          <div class="form-actions">
            <Button size="small" variant="ghost" disabled={saving()} onClick={closeForm}>{i18n().cancel}</Button>
            <Button size="small" disabled={!selectedSlug() || saving()} onClick={addCondition}>{i18n().save}</Button>
          </div>
        </div>
      </Show>

      <Show when={conditions()} fallback={<div class="loading">…</div>}>
        <Show when={visibleConditions().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <div class="conditions-list">
            <For each={visibleConditions()}>
              {([slug, value]) =>
                <ConditionCard
                  title={conditionName(slug)}
                  value={hasValue(slug) ? value : undefined}
                  disabled={saving()}
                  onChange={(amount) => changeCondition(slug, amount)}
                  onRemove={() => removeCondition(slug)}
                >
                  <Show when={conditions()?.[slug]?.description}>
                    <div
                      class="condition-description markdown-content"
                      innerHTML={conditions()[slug].description} // eslint-disable-line solid/no-innerhtml
                    />
                  </Show>
                </ConditionCard>
              }
            </For>
          </div>
        </Show>
      </Show>
    </section>
  );
};
