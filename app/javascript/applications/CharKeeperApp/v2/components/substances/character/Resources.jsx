import { createSignal, For, Show } from 'solid-js';

import { Edit } from '../../../assets';
import { Button, createSheet, Input, SectionHeading } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    amount: 'Health change amount',
    damage: 'Damage',
    decrease: 'Decrease',
    heal: 'Heal',
    health: 'Health',
    maximum: 'Maximum health',
    save: 'Save',
    increase: 'Increase',
    resources: 'Resources',
    temporaryHealth: 'Temporary health'
  },
  ru: {
    amount: 'Величина изменения здоровья',
    damage: 'Урон',
    decrease: 'Уменьшить',
    heal: 'Лечение',
    health: 'Здоровье',
    maximum: 'Максимум здоровья',
    save: 'Сохранить',
    increase: 'Увеличить',
    resources: 'Ресурсы',
    temporaryHealth: 'Временное здоровье'
  },
  es: {
    amount: 'Cantidad de cambio de salud',
    damage: 'Daño',
    decrease: 'Reducir',
    heal: 'Curación',
    health: 'Salud',
    maximum: 'Salud máxima',
    save: 'Guardar',
    increase: 'Aumentar',
    resources: 'Recursos',
    temporaryHealth: 'Salud temporal'
  }
};

const present = (value) => value !== undefined && value !== null;

const progress = (value, maximum) => {
  const currentValue = Number(value);
  const maximumValue = Number(maximum);
  if (!Number.isFinite(currentValue) || !Number.isFinite(maximumValue) || maximumValue <= 0) return 0;

  return Math.min(100, Math.max(0, (currentValue / maximumValue) * 100));
};

export const CharacterResourceBar = (props) => (
  <article class="character-resource" classList={{ interactive: Boolean(props.controls || props.onDecrease || props.onIncrease) }}>
    <div class="character-resource-heading">
      <span>{props.label}</span>
      <strong>
        {props.value ?? '—'}
        <Show when={present(props.maximum)}> / {props.maximum}</Show>
      </strong>
    </div>
    <Show when={props.hint}><small>{props.hint}</small></Show>
    <Show when={present(props.maximum) && props.track !== false}>
      <div class="character-resource-track" aria-hidden="true">
        <span
          classList={{ danger: props.tone === 'danger', warning: props.tone === 'warning' }}
          style={{ width: `${progress(props.value, props.maximum)}%` }}
        />
      </div>
    </Show>
    <Show when={present(props.temporary)}>
      <small>{props.temporaryLabel}: {props.temporary}</small>
    </Show>
    <Show when={props.controls || props.onDecrease || props.onIncrease}>
      <div class="character-resource-controls">
        <button type="button" disabled={!props.onDecrease} aria-label={`${props.decreaseLabel}: ${props.label}`} onClick={() => props.onDecrease?.()}>−</button>
        <button type="button" disabled={!props.onIncrease} aria-label={`${props.increaseLabel}: ${props.label}`} onClick={() => props.onIncrease?.()}>+</button>
      </div>
    </Show>
  </article>
);

export const CharacterResourceSlots = (props) => (
  <article
    class="character-resource character-resource-slots-card"
    classList={{ compact: props.compact }}
  >
    <Show when={!props.compact}>
      <div class="character-resource-heading">
        <span>{props.label}</span>
        <strong>{props.value ?? 0} / {props.maximum ?? 0}</strong>
      </div>
    </Show>
    <div class="character-resource-slots">
      <For each={Array.from({ length: (Number(props.maximum) || 0) + (Number(props.disabled) || 0) })}>
        {(_, index) => {
          const disabled = () => index() >= Number(props.maximum || 0);
          const active = () => index() < Number(props.value || 0);
          const increaseDisabled = () => !active() && props.canIncrease === false;

          return (
            <button
              type="button"
              classList={{ active: active(), disabled: disabled() || increaseDisabled() }}
              disabled={disabled() || increaseDisabled() || !props.onChange}
              aria-label={`${props.label}: ${index() + 1}`}
              aria-pressed={active()}
              onClick={() => props.onChange?.(active() && index() + 1 === Number(props.value || 0) ? index() : index() + 1)}
            />
          );
        }}
      </For>
    </div>
  </article>
);

export const CharacterToggleResource = (props) => (
  <article class="character-resource character-toggle-resource">
    <span>{props.label}</span>
    <button
      type="button"
      classList={{ active: props.active }}
      aria-pressed={props.active}
      onClick={() => props.onToggle?.(!props.active)}
    >
      {props.active ? props.activeLabel : props.inactiveLabel}
    </button>
  </article>
);

export const CharacterDieResource = (props) => (
  <article class="character-resource character-die-resource">
    <span>{props.label}</span>
    <div>
      <button
        type="button"
        disabled={Number(props.die) <= Number(props.minimum)}
        aria-label={props.decreaseLabel}
        onClick={() => props.onChangeDie?.(Number(props.die) - Number(props.step || 2))}
      >−</button>
      <button
        type="button"
        class="character-die-toggle"
        classList={{ active: props.active }}
        aria-pressed={props.active}
        onClick={() => props.onToggle?.(!props.active)}
      >
        d{props.die}
        <small>{props.active ? props.activeLabel : props.inactiveLabel}</small>
      </button>
      <button
        type="button"
        disabled={Number(props.die) >= Number(props.maximum)}
        aria-label={props.increaseLabel}
        onClick={() => props.onChangeDie?.(Number(props.die) + Number(props.step || 2))}
      >+</button>
    </div>
  </article>
);

export const CharacterResourceStat = (props) => (
  <article class="character-resource-stat" classList={{ interactive: Boolean(props.onClick) }}>
    <Show
      when={props.onClick}
      fallback={
        <>
          <span>{props.label}</span>
          <strong>{props.value ?? '—'}</strong>
        </>
      }
    >
      <button type="button" aria-label={props.label} onClick={() => props.onClick?.()}>
        <span>{props.label}</span>
        <strong>{props.value ?? '—'}</strong>
      </button>
    </Show>
  </article>
);

const MaximumHealth = (props) => {
  const [maximum, setMaximum] = createSignal('');
  const [pending, setPending] = createSignal(false);
  const { Sheet, openSheet, closeSheet } = createSheet();

  const edit = () => {
    setMaximum(String(props.maximum));
    openSheet();
  };

  const save = async (event) => {
    event.preventDefault();
    if (pending()) return;

    setPending(true);
    try {
      await props.onSave(Number(maximum()), closeSheet);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        class="character-stat-settings"
        aria-label={props.labels.maximum}
        title={props.labels.maximum}
        aria-haspopup="dialog"
        onClick={edit}
      ><Edit size={18} /></button>
      <Sheet title={props.labels.maximum}>
        <form class="leveling-form" onSubmit={save}>
          <Input type="number" inputmode="numeric" label={props.labels.maximum} min={props.minimum} required value={maximum()} onInput={setMaximum} />
          <Button type="submit" disabled={pending() || !maximum() || Number(maximum()) === props.maximum}>{props.labels.save}</Button>
        </form>
      </Sheet>
    </>
  );
};

export const CharacterHealth = (props) => {
  const [locale] = useAppLocale();
  const [amount, setAmount] = createSignal(1);

  const i18n = () => localize(TRANSLATION, locale());
  const label = () => props.label || i18n().health;

  const value = () => Math.max(1, Number(amount()) || 1);

  return (
    <section class="character-health-panel">
      <div class="character-health-layout">
        <div class="character-health-summary">
          <SectionHeading title={props.status ? `${label()} (${props.status})` : label()}>
            <div class="character-health-rest">
              {props.action}
              <Show when={props.onMaximumChange}>
                <MaximumHealth labels={i18n()} maximum={props.maximum} minimum={props.minimum ?? 0} onSave={props.onMaximumChange} />
              </Show>
            </div>
          </SectionHeading>
          <div class="character-health-value">
            <strong>{props.value ?? '—'}</strong>
            <span>/ {props.maximum ?? '—'}</span>
          </div>
          <div class="character-health-track" aria-hidden="true">
            <span style={{ width: `${progress(props.value, props.maximum)}%` }} />
          </div>
          <Show when={present(props.temporary)}>
            <div class="character-temporary-health">
              <span>{props.temporaryLabel || i18n().temporaryHealth}</span>
              <div>
                <button
                  type="button"
                  disabled={!props.onTemporaryDecrease}
                  aria-label={`${i18n().decrease}: ${props.temporaryLabel || i18n().temporaryHealth}`}
                  onClick={() => props.onTemporaryDecrease?.()}
                >−</button>
                <strong>{props.temporary}</strong>
                <button
                  type="button"
                  disabled={!props.onTemporaryIncrease}
                  aria-label={`${i18n().increase}: ${props.temporaryLabel || i18n().temporaryHealth}`}
                  onClick={() => props.onTemporaryIncrease?.()}
                >+</button>
              </div>
            </div>
          </Show>
        </div>
        <Show when={props.onDamage || props.onHeal}>
          <div class="character-health-actions">
            <Button size="small" variant="danger" disabled={!props.onDamage} onClick={() => props.onDamage?.(value())}>
              {props.damageLabel || i18n().damage}
            </Button>
            <Input
              type="number"
              inputmode="numeric"
              min="1"
              value={amount()}
              aria-label={props.amountLabel || i18n().amount}
              onInput={(nextValue) => setAmount(nextValue)}
            />
            <Button size="small" disabled={!props.onHeal} onClick={() => props.onHeal?.(value())}>
              {i18n().heal}
            </Button>
          </div>
        </Show>
      </div>
    </section>
  );
};

export const CharacterResourceSection = (props) => {
  const [locale] = useAppLocale();

  const i18n = () => localize(TRANSLATION, locale());

  return (
    <section class="character-resource-section">
      <SectionHeading title={props.label || i18n().resources}>
        {props.action}
      </SectionHeading>
      {props.settings}
      {props.before}
      <div class="character-resource-grid">{props.children}</div>
    </section>
  );
};
