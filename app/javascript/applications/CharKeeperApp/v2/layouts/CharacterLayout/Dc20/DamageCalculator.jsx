import { createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Checkbox, DisclosureCard, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, signed, translate } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    calculator: 'Damage calculator',
    incoming: 'Incoming damage',
    type: 'Damage type',
    result: 'Damage taken',
    edit: 'Edit resistances',
    effect: 'Effect',
    immune: 'Immunity',
    limited: 'Limited resistance',
    eligibleHit: 'Normal or heavy hit (non-critical)',
    resist: 'Resistance',
    vulner: 'Vulnerability',
    add: 'Add',
    remove: 'Remove',
    save: 'Save',
    cancel: 'Cancel'
  },
  ru: {
    calculator: 'Калькулятор урона',
    incoming: 'Входящий урон',
    type: 'Тип урона',
    result: 'Полученный урон',
    edit: 'Изменить сопротивления',
    effect: 'Воздействие',
    immune: 'Иммунитет',
    limited: 'Ограниченное сопротивление',
    eligibleHit: 'Обычное или тяжёлое попадание без критического удара',
    resist: 'Сопротивление',
    vulner: 'Уязвимость',
    add: 'Добавить',
    remove: 'Убрать',
    save: 'Сохранить',
    cancel: 'Отменить'
  },
  es: {
    calculator: 'Calculadora de daño',
    incoming: 'Daño entrante',
    type: 'Tipo de daño',
    result: 'Daño recibido',
    edit: 'Editar resistencias',
    effect: 'Efecto',
    immune: 'Inmunidad',
    limited: 'Resistencia limitada',
    eligibleHit: 'Impacto normal o fuerte sin crítico',
    resist: 'Resistencia',
    vulner: 'Vulnerabilidad',
    add: 'Añadir',
    remove: 'Quitar',
    save: 'Guardar',
    cancel: 'Cancelar'
  }
};

export const Dc20DamageCalculator = (props) => {
  const [incoming, setIncoming] = createSignal('');
  const [type, setType] = createSignal();
  const [draft, setDraft] = createSignal();
  const [effect, setEffect] = createSignal('resist');
  const [effectType, setEffectType] = createSignal();
  const [eligibleHit, setEligibleHit] = createSignal(false);
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const types = createMemo(() => translate(config.damages, locale()));
  const effectTypes = createMemo(() => {
    const options = { ...types(), ...translate(config.damageGroups, locale()) };
    delete options.true;

    return options;
  });
  const effectOptions = createMemo(() => ({
    resist: i18n().resist,
    limited: i18n().limited,
    vulner: i18n().vulner,
    immune: i18n().immune
  }));

  const selectedDamage = () => props.character.damages?.[type()];
  const result = createMemo(() => {
    const amount = Math.max(0, Number(incoming()) || 0);
    const damage = selectedDamage();
    if (!damage || amount === 0) return amount;
    if (damage.immune) return 0;

    const adjusted = Math.max(0, amount - damage.abs);
    const multiplier = damage.multi + (damage.limited && eligibleHit() ? 1 : 0);
    if (multiplier > 0) return adjusted <= 1 ? 0 : Math.ceil(adjusted / 2);

    return multiplier < 0 ? adjusted * 2 : adjusted;
  });

  const effectText = (values) => {
    if (values.immune) return i18n().immune;

    return [
      values.abs && signed(-values.abs),
      values.limited && i18n().limited,
      values.multi && (values.multi > 0 ? i18n().resist : i18n().vulner)
    ].filter(Boolean).join(' / ');
  };

  const effectValue = (kind, value) => {
    if (value === 'half') return '×½';
    if (value === 'double') return '×2';
    if (Number(value) > 0) return signed(kind === 'vulner' ? Number(value) : -Number(value));

    return '';
  };

  const addEffect = () => setDraft((current) => [...current, [effectType(), effect()]]);

  const save = async () => {
    setPending(true);
    const response = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, { resistances: draft() });

    performResponse(
      response,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(response.character);
        setDraft(undefined);
      }
    );
    setPending(false);
  };

  return (
    <DisclosureCard title={i18n().calculator}>
      <div class="damage-effects-panel">
        <Show
          when={draft()}
          fallback={
            <>
              <div class="damage-effects-form">
                <Input label={i18n().incoming} type="number" min="0" value={incoming()} onInput={setIncoming} />
                <Select label={i18n().type} options={types()} value={type()} onSelect={setType} />
                <output class="dc20-damage-result" aria-live="polite">
                  <span>{i18n().result}</span>
                  <strong>{type() && incoming() !== '' ? result() : '—'}</strong>
                </output>
              </div>
              <Show when={selectedDamage()?.limited}>
                <Checkbox label={i18n().eligibleHit} checked={eligibleHit()} onChange={setEligibleHit} />
              </Show>
              <For each={Object.entries(props.character.damages || {})}>
                {([slug, values]) =>
                  <Show when={effectText(values)}>
                    {(text) => <div class="damage-effect-row"><span>{types()[slug] || slug}</span><span>{text()}</span></div>}
                  </Show>
                }
              </For>
              <div class="damage-effects-actions">
                <Button size="small" variant="secondary" onClick={() => setDraft(props.character.resistances || [])}>{i18n().edit}</Button>
              </div>
            </>
          }
        >
          <For each={draft()}>
            {([slug, kind, value], index) =>
              <div class="damage-effect-row">
                <span>{effectTypes()[slug] || slug} · {effectOptions()[kind] || kind} {effectValue(kind, value)}</span>
                <Button
                  size="small"
                  variant="secondary"
                  disabled={pending()}
                  onClick={() => setDraft((current) => current.filter((_, position) => position !== index()))}
                >{i18n().remove}</Button>
              </div>
            }
          </For>
          <div class="damage-effects-form">
            <Select label={i18n().type} options={effectTypes()} value={effectType()} onSelect={setEffectType} />
            <Select label={i18n().effect} options={effectOptions()} value={effect()} onSelect={setEffect} />
            <Button size="small" variant="secondary" disabled={!effectType() || pending()} onClick={addEffect}>{i18n().add}</Button>
          </div>
          <div class="damage-effects-actions">
            <Button size="small" variant="secondary" disabled={pending()} onClick={() => setDraft(undefined)}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={save}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
    </DisclosureCard>
  );
};
