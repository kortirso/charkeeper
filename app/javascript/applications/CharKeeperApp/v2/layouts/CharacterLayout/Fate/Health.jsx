import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const CONSEQUENCE_SLOTS = ['mild', 'moderate', 'severe'];

const TRANSLATION = {
  en: {
    cancel: 'Cancel',
    clear: 'Clear stress',
    consequences: 'Consequences',
    edit: 'Edit',
    health: 'Health',
    mental: 'Mental stress',
    mild: 'Mild (2)',
    moderate: 'Moderate (4)',
    modes: {
      core: 'Core',
      condensed: 'Condensed'
    },
    physical: 'Physical stress',
    save: 'Save',
    severe: 'Severe (6)',
    stressMode: 'Stress mode'
  },
  ru: {
    cancel: 'Отмена',
    clear: 'Очистить стресс',
    consequences: 'Последствия',
    edit: 'Изменить',
    health: 'Здоровье',
    mental: 'Ментальный стресс',
    mild: 'Лёгкое (2)',
    moderate: 'Среднее (4)',
    modes: {
      core: 'Базовый',
      condensed: 'Упрощённый'
    },
    physical: 'Физический стресс',
    save: 'Сохранить',
    severe: 'Серьёзное (6)',
    stressMode: 'Режим здоровья'
  },
  es: {
    cancel: 'Cancelar',
    clear: 'Limpiar estrés',
    consequences: 'Consecuencias',
    edit: 'Editar',
    health: 'Salud',
    mental: 'Estrés mental',
    mild: 'Leve (2)',
    moderate: 'Moderada (4)',
    modes: {
      core: 'Básico',
      condensed: 'Condensado'
    },
    physical: 'Estrés físico',
    save: 'Guardar',
    severe: 'Grave (6)',
    stressMode: 'Modo de estrés'
  }
};

export const FateHealth = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [stressMode, setStressMode] = createSignal('core');
  const [consequences, setConsequences] = createSignal({});

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const selectedStress = () => props.character.selected_stress || {};

  const reset = () => batch(() => {
    setStressMode(props.character.stress_system || 'core');
    setConsequences({ ...(props.character.consequences || {}) });
  });

  createEffect(() => {
    props.character.id;
    if (!editing()) reset();
  });

  const updateCharacter = async (payload, onSuccess) => {
    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'fate', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSuccess?.();
      }
    );
    setPending(false);
  };

  const toggleStress = (track, index) => {
    const bit = 2 ** index;
    const current = Number(selectedStress()[track] || 0);
    const value = (current & bit) !== 0 ? current - bit : current + bit;

    updateCharacter({ selected_stress: { ...selectedStress(), [track]: value } });
  };

  const clearStress = () => updateCharacter({ selected_stress: {} });

  const cancelEditing = () => batch(() => {
    reset();
    setEditing(false);
  });

  const saveChanges = () => updateCharacter(
    { stress_system: stressMode(), consequences: consequences() },
    () => setEditing(false)
  );

  const stressTrack = (track, label) => (
    <article class="fate-stress-track">
      <div class="fate-stress-heading">
        <h3>{label}</h3>
        <span>{props.character.max_stress?.[track] || 0}</span>
      </div>
      <div class="fate-stress-boxes">
        <For each={Array.from({ length: props.character.max_stress?.[track] || 0 }, (_, index) => index)}>
          {(index) =>
            <button
              type="button"
              classList={{ active: (Number(selectedStress()[track] || 0) & (2 ** index)) !== 0 }}
              aria-pressed={(Number(selectedStress()[track] || 0) & (2 ** index)) !== 0}
              disabled={pending()}
              onClick={() => toggleStress(track, index)}
            >
              {stressMode() === 'core' ? index + 1 : '•'}
            </button>
          }
        </For>
      </div>
    </article>
  );

  return (
    <section class="character-stat-section fate-health-section">
      <div class="character-stat-heading">
        <div><h2>{i18n().health}</h2></div>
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
      <Show when={editing()}>
        <Select
          label={i18n().stressMode}
          options={i18n().modes}
          selectedValue={stressMode()}
          onSelect={setStressMode}
        />
      </Show>
      <div class="fate-stress-grid">
        {stressTrack('physical', i18n().physical)}
        {stressTrack('mental', i18n().mental)}
      </div>
      <div class="fate-health-actions">
        <Button size="small" variant="secondary" disabled={pending()} onClick={clearStress}>{i18n().clear}</Button>
      </div>
      <div class="fate-consequences">
        <h2>{i18n().consequences}</h2>
        <For each={CONSEQUENCE_SLOTS}>
          {(slot) =>
            <Show
              when={editing()}
              fallback={
                <article class="fate-consequence">
                  <span>{i18n()[slot]}</span>
                  <strong>{consequences()[slot] || '—'}</strong>
                </article>
              }
            >
              <Input
                label={i18n()[slot]}
                value={consequences()[slot] || ''}
                onInput={(value) => setConsequences({ ...consequences(), [slot]: value })}
              />
            </Show>
          }
        </For>
      </div>
    </section>
  );
};
