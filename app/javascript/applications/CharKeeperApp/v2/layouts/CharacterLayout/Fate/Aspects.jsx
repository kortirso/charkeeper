import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { CharacterIdentity, Input, TextArea, DetailCard, SectionEditActions, SectionHeading } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const ASPECT_SLOTS = ['a', 'b', 'c'];

const TRANSLATION = {
  en: {
    aspect: 'Aspect',
    aspects: 'Aspects',
    description: 'Description',
    fatePoints: 'Fate points',
    highConcept: 'High concept',
    removePoint: 'Remove fate point',
    addPoint: 'Add fate point',
    trouble: 'Trouble'
  },
  ru: {
    aspect: 'Аспект',
    aspects: 'Аспекты',
    description: 'Описание',
    fatePoints: 'Жетоны судьбы',
    highConcept: 'Концепция',
    removePoint: 'Убавить жетон судьбы',
    addPoint: 'Добавить жетон судьбы',
    trouble: 'Проблема'
  },
  es: {
    aspect: 'Aspecto',
    aspects: 'Aspectos',
    description: 'Descripción',
    fatePoints: 'Puntos de destino',
    highConcept: 'Concepto principal',
    removePoint: 'Quitar punto de destino',
    addPoint: 'Añadir punto de destino',
    trouble: 'Problema'
  }
};

export const FateAspects = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [aspects, setAspects] = createSignal({});
  const [phaseTrio, setPhaseTrio] = createSignal({});

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const reset = () => batch(() => {
    setAspects({ ...(props.character.aspects || {}) });
    setPhaseTrio({ ...(props.character.phase_trio || {}) });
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

  const cancelEditing = () => batch(() => {
    reset();
    setEditing(false);
  });

  const saveChanges = () => updateCharacter(
    { aspects: aspects(), phase_trio: phaseTrio() },
    () => setEditing(false)
  );

  const changePoints = (direction) => {
    const fatePoints = Math.max(0, Number(props.character.fate_points || 0) + direction);
    if (fatePoints === props.character.fate_points) return;

    updateCharacter({ fate_points: fatePoints });
  };

  return (
    <CharacterIdentity {...props}>
      <section class="character-stat-section fate-aspects-section">
        <div class="fate-points-card">
          <div>
            <span>{i18n().fatePoints}</span>
            <strong>{props.character.fate_points} / {props.character.refresh_points}</strong>
          </div>
          <div class="fate-point-controls">
            <button
              type="button"
              aria-label={i18n().removePoint}
              disabled={pending() || Number(props.character.fate_points) === 0}
              onClick={() => changePoints(-1)}
            >
              −
            </button>
            <button
              type="button"
              aria-label={i18n().addPoint}
              disabled={pending()}
              onClick={() => changePoints(1)}
            >
              +
            </button>
          </div>
        </div>
        <SectionHeading title={i18n().aspects} variant="stat">
          <SectionEditActions
            editing={editing()}
            pending={pending()}
            onEdit={() => setEditing(true)}
            onCancel={cancelEditing}
            onSave={saveChanges}
          />
        </SectionHeading>
        <Show
          when={editing()}
          fallback={
            <div class="character-details-list">
              <DetailCard label={i18n().highConcept} value={aspects().concept || '—'} highlighted />
              <DetailCard label={i18n().trouble} value={aspects().trouble || '—'} highlighted />
              <For each={ASPECT_SLOTS}>
                {(slot) =>
                  <DetailCard label={i18n().aspect} value={aspects()[slot] || '—'} description={phaseTrio()[slot]} />
                }
              </For>
            </div>
          }
        >
          <div class="character-details-editor">
            <Input
              label={i18n().highConcept}
              maxlength="100"
              value={aspects().concept || ''}
              onInput={(value) => setAspects({ ...aspects(), concept: value })}
            />
            <Input
              label={i18n().trouble}
              maxlength="100"
              value={aspects().trouble || ''}
              onInput={(value) => setAspects({ ...aspects(), trouble: value })}
            />
            <For each={ASPECT_SLOTS}>
              {(slot) =>
                <div class="character-detail-editor">
                  <Input
                    label={i18n().aspect}
                    maxlength="100"
                    value={aspects()[slot] || ''}
                    onInput={(value) => setAspects({ ...aspects(), [slot]: value })}
                  />
                  <TextArea
                    label={i18n().description}
                    maxlength="1000"
                    rows="3"
                    value={phaseTrio()[slot] || ''}
                    onInput={(value) => setPhaseTrio({ ...phaseTrio(), [slot]: value })}
                  />
                </div>
              }
            </For>
          </div>
        </Show>
      </section>
    </CharacterIdentity>
  );
};
