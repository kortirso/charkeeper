import { createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';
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
    amount: 'Value',
    immune: 'Immunity',
    resist: 'Resistance',
    vulner: 'Vulnerability',
    half: 'Half',
    double: 'Double',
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
    amount: 'Значение',
    immune: 'Иммунитет',
    resist: 'Сопротивление',
    vulner: 'Уязвимость',
    half: 'Половина',
    double: 'Двойной',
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
    amount: 'Valor',
    immune: 'Inmunidad',
    resist: 'Resistencia',
    vulner: 'Vulnerabilidad',
    half: 'Mitad',
    double: 'Doble',
    add: 'Añadir',
    remove: 'Quitar',
    save: 'Guardar',
    cancel: 'Cancelar'
  }
};

const VALUES = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index + 1, index + 1]));

export const Dc20DamageCalculator = (props) => {
  const [incoming, setIncoming] = createSignal('');
  const [type, setType] = createSignal();
  const [draft, setDraft] = createSignal();
  const [effect, setEffect] = createSignal('resist');
  const [effectType, setEffectType] = createSignal();
  const [effectValue, setEffectValue] = createSignal('1');
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const types = createMemo(() => translate(config.damages, locale()));
  const effectTypes = createMemo(() => ({ ...types(), ...translate(config.damageGroups, locale()) }));
  const effectOptions = createMemo(() => ({ resist: i18n().resist, vulner: i18n().vulner, immune: i18n().immune }));
  const amounts = createMemo(() => effect() === 'resist' ? { ...VALUES, half: i18n().half } : { ...VALUES, double: i18n().double });

  const result = createMemo(() => {
    const amount = Math.max(0, Number(incoming()) || 0);
    const damage = props.character.damages?.[type()];
    if (!damage || amount === 0) return amount;
    if (damage.immune) return 0;

    const { abs, multi } = damage;
    if (abs > 0 && multi > 0) return amount / 2;
    if (abs < 0 && multi < 0) return amount * 2;

    const adjusted = Math.max(0, amount - abs);
    if (multi > 0) return abs === 0 && amount === 1 ? 0 : Math.round(adjusted / 2);
    return multi < 0 ? adjusted * 2 : adjusted;
  });

  const effectText = (values) => {
    if (values.immune) return i18n().immune;

    const { abs, multi } = values;
    return [
      abs && Math.sign(abs) !== Math.sign(multi) && `${abs > 0 ? i18n().resist : i18n().vulner} (${Math.abs(abs)})`,
      multi && (multi > 0 ? `${i18n().resist} (${i18n().half})` : `${i18n().vulner} (${i18n().double})`)
    ].filter(Boolean).join(' / ');
  };

  const addEffect = () => {
    const entry = [effectType(), effect()];
    if (effect() !== 'immune') entry.push(effectValue());

    setDraft((current) => [...current, entry]);
  };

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
    <details class="dc20-option-group">
      <summary>{i18n().calculator}</summary>
      <div class="dc20-option-group-content dc20-panel">
        <Show
          when={draft()}
          fallback={
            <>
              <div class="dc20-inline-form">
                <Input label={i18n().incoming} type="number" min="0" value={incoming()} onInput={setIncoming} />
                <Select label={i18n().type} options={types()} value={type()} onSelect={setType} />
                <output class="dc20-damage-result" aria-live="polite">
                  <span>{i18n().result}</span>
                  <strong>{type() && incoming() !== '' ? result() : '—'}</strong>
                </output>
              </div>
              <For each={Object.entries(props.character.damages || {})}>
                {([slug, values]) =>
                  <Show when={effectText(values)}>
                    {(text) => <div class="dc20-option-row"><span>{types()[slug] || slug}</span><span>{text()}</span></div>}
                  </Show>
                }
              </For>
              <div class="dc20-panel-actions">
                <Button size="small" variant="secondary" onClick={() => setDraft(props.character.resistances || [])}>{i18n().edit}</Button>
              </div>
            </>
          }
        >
          <For each={draft()}>
            {([slug, kind, value], index) =>
              <div class="dc20-option-row">
                <span>{effectTypes()[slug] || slug} · {effectOptions()[kind]} {value && `(${i18n()[value] || value})`}</span>
                <Button
                  size="small"
                  variant="secondary"
                  disabled={pending()}
                  onClick={() => setDraft((current) => current.filter((_, position) => position !== index()))}
                >{i18n().remove}</Button>
              </div>
            }
          </For>
          <div class="dc20-inline-form">
            <Select label={i18n().type} options={effectTypes()} value={effectType()} onSelect={setEffectType} />
            <Select label={i18n().effect} options={effectOptions()} value={effect()} onSelect={(value) => {
              setEffect(value);
              setEffectValue('1');
            }} />
            <Show when={effect() !== 'immune'}>
              <Select label={i18n().amount} options={amounts()} value={effectValue()} onSelect={setEffectValue} />
            </Show>
            <Button size="small" variant="secondary" disabled={!effectType() || pending()} onClick={addEffect}>{i18n().add}</Button>
          </div>
          <div class="dc20-panel-actions">
            <Button size="small" variant="secondary" disabled={pending()} onClick={() => setDraft(undefined)}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={save}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
    </details>
  );
};
