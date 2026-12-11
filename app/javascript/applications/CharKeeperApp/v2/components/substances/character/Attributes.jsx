import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, Input } from '../../../components';
import { Star, Upgrade } from '../../../assets';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterAttributesRequest } from './api';

const TRANSLATION = {
  en: {
    cancel: 'Cancel',
    decrease: 'Decrease',
    edit: 'Edit',
    increase: 'Increase',
    save: 'Save'
  },
  ru: {
    cancel: 'Отмена',
    decrease: 'Уменьшить',
    edit: 'Изменить',
    increase: 'Увеличить',
    save: 'Сохранить'
  },
  es: {
    cancel: 'Cancelar',
    decrease: 'Reducir',
    edit: 'Editar',
    increase: 'Aumentar',
    save: 'Guardar'
  }
};

const signed = (value) => value > 0 ? `+${value}` : value ?? '—';

export const CharacterAttributes = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal({});
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const formatValue = (value) => props.formatValue ? props.formatValue(value) : signed(value);

  createEffect(() => {
    props.character.id;
    props.values;
    if (!editing()) setDraft({ ...props.values });
  });

  const changeValue = (slug, direction) => {
    const currentValue = Number(draft()[slug] ?? 0);
    const nextValue = props.changeValue ? props.changeValue(currentValue, direction, slug) : currentValue + direction;
    setDraft({ ...draft(), [slug]: nextValue });
  };

  const selectQuickValue = (slug, value) => setDraft({ ...draft(), [slug]: value });

  const cancelEditing = () => {
    batch(() => {
      setDraft({ ...props.values });
      setEditing(false);
    });
  };

  const saveChanges = async () => {
    setPending(true);

    const payload = props.buildPayload ? props.buildPayload(draft()) : { [props.field]: draft() };
    const result = await updateCharacterAttributesRequest(appState.accessToken, props.character.provider, props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          props.onSaved(result.character);
          setEditing(false);
        });
      }
    );
    setPending(false);
  };

  const openScenario = (factory, slug) => {
    const scenario = factory?.(slug);
    if (scenario) props.onOpenRoll?.(scenario);
  };

  return (
    <section class="character-stat-section">
      <div class="character-stat-heading">
        <div>
          <h2>{props.title}</h2>
          <Show when={props.hint}>
            <span class="character-stat-heading-hint">{props.hint}</span>
          </Show>
        </div>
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
      <Show when={editing() && props.editorNotice}>
        <div class="character-stat-editor-notice">{props.editorNotice(draft())}</div>
      </Show>
      <Show when={editing() && props.preset}>
        <Button size="small" variant="secondary" onClick={() => setDraft({ ...props.preset.values })}>
          {props.preset.label}
        </Button>
      </Show>
      <div class={`character-stat-grid ${props.gridClass || 'character-stat-grid-six'}`}>
        <For each={props.items}>
          {(item) =>
            <article
              class="character-stat character-attribute-card"
              classList={{ 'character-attribute-card-editing': editing() }}
            >
              <Show
                when={!editing()}
                fallback={
                  <>
                    <p class="character-stat-title">{item.name}</p>
                    <Show
                      when={props.inputMode}
                      fallback={
                        <div class="character-attribute-edit-value">
                          <strong>{props.formatEditValue ? props.formatEditValue(draft()[item.slug]) : draft()[item.slug]}</strong>
                          <Show when={props.halfStep?.(draft()[item.slug], item.slug)}>
                            <span title={props.halfStepLabel}><Upgrade size="14" /></span>
                          </Show>
                        </div>
                      }
                    >
                      <Input
                        class="character-attribute-input"
                        type="number"
                        inputmode="numeric"
                        value={draft()[item.slug]}
                        aria-label={item.name}
                        onInput={(value) => setDraft({ ...draft(), [item.slug]: Number(value) })}
                      />
                    </Show>
                    <Show when={props.quickValues}>
                      <div class="character-attribute-quick-values">
                        <For each={props.quickValues}>
                          {(value) =>
                            <button
                              type="button"
                              classList={{ active: Number(draft()[item.slug]) === value }}
                              aria-label={`${item.name}: ${value}`}
                              aria-pressed={Number(draft()[item.slug]) === value}
                              disabled={props.canSelectQuickValue && !props.canSelectQuickValue(value, item.slug, draft())}
                              onClick={() => selectQuickValue(item.slug, value)}
                            >
                              {value}
                            </button>
                          }
                        </For>
                      </div>
                    </Show>
                    <Show when={!props.inputMode}>
                      <div class="character-attribute-controls">
                        <button
                          type="button"
                          class="stepper-button"
                          aria-label={`${i18n().decrease}: ${item.name}`}
                          disabled={props.canDecrease && !props.canDecrease(draft()[item.slug], item.slug, draft())}
                          onClick={() => changeValue(item.slug, -1)}
                        >−</button>
                        <button
                          type="button"
                          class="stepper-button"
                          aria-label={`${i18n().increase}: ${item.name}`}
                          disabled={props.canIncrease && !props.canIncrease(draft()[item.slug], item.slug, draft())}
                          onClick={() => changeValue(item.slug, 1)}
                        >+</button>
                      </div>
                    </Show>
                  </>
                }
              >
                <button
                  type="button"
                  class="character-attribute-check"
                  classList={{ 'character-stat-rollable': Boolean(props.scenarioFor) }}
                  disabled={!props.scenarioFor}
                  onClick={() => openScenario(props.scenarioFor, item.slug)}
                >
                  <span class="character-stat-title">
                    <Show when={props.primarySlug === item.slug}><Star size="14" /></Show>
                    {item.name}
                  </span>
                  <strong>{formatValue(props.displayValues?.[item.slug])}</strong>
                  <Show when={props.scoreValues}>
                    <small>{props.scoreValues[item.slug]}</small>
                  </Show>
                  <Show when={props.halfStep?.(props.values[item.slug], item.slug)}>
                    <span class="character-attribute-half-step" title={props.halfStepLabel}><Upgrade size="14" /></span>
                  </Show>
                  <Show when={props.detailsFor?.(item.slug)}>
                    <span class="character-attribute-details">{props.detailsFor(item.slug)}</span>
                  </Show>
                </button>
                <Show when={props.saveValues}>
                  <button
                    type="button"
                    class="character-attribute-save"
                    classList={{ 'character-stat-rollable': Boolean(props.saveScenarioFor) }}
                    disabled={!props.saveScenarioFor}
                    onClick={() => openScenario(props.saveScenarioFor, item.slug)}
                  >
                    <span>{props.saveLabel}</span>
                    <strong>{signed(props.saveValues[item.slug])}</strong>
                  </button>
                </Show>
              </Show>
            </article>
          }
        </For>
      </div>
      <Show when={props.derivedItems?.length > 0 && !editing()}>
        <div class="character-stat-grid character-stat-grid-derived">
          <For each={props.derivedItems}>
            {(item) =>
              <button
                type="button"
                class="character-stat character-stat-rollable"
                disabled={!item.scenario}
                onClick={() => item.scenario && props.onOpenRoll?.(item.scenario)}
              >
                <span class="character-stat-title">{item.name}</span>
                <strong>{formatValue(item.value)}</strong>
              </button>
            }
          </For>
        </div>
      </Show>
    </section>
  );
};
