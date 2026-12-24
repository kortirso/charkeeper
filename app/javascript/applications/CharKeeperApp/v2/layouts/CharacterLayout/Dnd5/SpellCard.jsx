import { createMemo, createResource, createSignal, Show } from 'solid-js';

import { Button, DisclosureCard, TextArea } from '../../../components';
import { useAppState } from '../../../context';
import { localize, signed } from '../../../helpers';
import config from '../../../data/dnd2024.json';
import { useDndLocale } from './locale';
import { fetchSpellDescription } from '../Dnd2024/api';

const TRANSLATION = {
  en: {
    level: 'Level',
    cantrip: 'Cantrip',
    attack: 'Spell attack',
    dc: 'Save DC',
    castLevel: 'Cast at level',
    ritual: 'Ritual',
    concentration: 'Concentration',
    notes: 'Notes',
    save: 'Save',
    perDay: 'per day',
    loading: 'Loading description…',
    A: 'Action',
    BA: 'Bonus action',
    R: 'Reaction',
    self: 'Self',
    touch: 'Touch',
    ft: 'ft',
    mile: 'mi',
    instant: 'Instantaneous',
    r: 'round',
    m: 'min',
    h: 'hr',
    d: 'day',
    heal: 'Healing',
    buff: 'Buff',
    debuff: 'Debuff'
  },
  ru: {
    level: 'Уровень',
    cantrip: 'Заговор',
    attack: 'Атака заклинанием',
    dc: 'Сл спасброска',
    castLevel: 'Как заклинание уровня',
    ritual: 'Ритуал',
    concentration: 'Концентрация',
    notes: 'Заметка',
    save: 'Сохранить',
    perDay: 'в день',
    loading: 'Загрузка описания…',
    A: 'Действие',
    BA: 'Бонусное действие',
    R: 'Реакция',
    self: 'На себя',
    touch: 'Касание',
    ft: 'фт',
    mile: 'миль',
    instant: 'Мгновенно',
    r: 'раунд',
    m: 'мин',
    h: 'ч',
    d: 'дн.',
    heal: 'Лечение',
    buff: 'Усиление',
    debuff: 'Ослабление'
  },
  es: {
    level: 'Nivel',
    cantrip: 'Truco',
    attack: 'Ataque de conjuro',
    dc: 'CD de salvación',
    castLevel: 'Lanzado a nivel',
    ritual: 'Ritual',
    concentration: 'Concentración',
    notes: 'Notas',
    save: 'Guardar',
    perDay: 'al día',
    loading: 'Cargando descripción…',
    A: 'Acción',
    BA: 'Acción adicional',
    R: 'Reacción',
    self: 'A sí mismo',
    touch: 'Toque',
    ft: 'pies',
    mile: 'mi',
    instant: 'Instantáneo',
    r: 'asalto',
    m: 'min',
    h: 'h',
    d: 'día',
    heal: 'Curación',
    buff: 'Mejora',
    debuff: 'Debilitamiento'
  }
};

export const SpellCard = (props) => {
  const [expanded, setExpanded] = createSignal(false);
  const [notes, setNotes] = createSignal();

  const [appState] = useAppState();
  const locale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const spell = () => props.spell;
  const classic = () => props.character.provider === 'dnd5';

  const [description] = createResource(
    () => !classic() && expanded() && spell().id,
    async (id) => (await fetchSpellDescription(appState.accessToken, id)).description
  );

  const stats = createMemo(() => {
    const ability = props.entry?.spell_ability;
    if (!ability) {
      const info = spell().data || props.character.spell_classes[props.entry?.prepared_by || props.activeClass];
      return info?.save_dc != null || info?.attack_bonus != null ? info : undefined;
    }

    const attack = props.character.proficiency_bonus + props.character.modifiers[ability];
    return { attack_bonus: attack, save_dc: 8 + attack };
  });

  const scale = (text) => {
    if (!spell().damage_up || !text) return text;
    const dice = 1 + [5, 11, 17].filter((level) => props.character.level >= level).length;
    return text.replace(/\b1d(?=\d)/, `${dice}d`);
  };

  const measure = (value) => {
    if (!value || value === 'none') return;
    const [amount, unit] = value.split(',');
    return unit ? `${amount} ${i18n()[unit] || unit}` : i18n()[value] || value;
  };

  const details = createMemo(() => {
    const item = spell();
    if (classic()) {
      const bonuses = item.data || props.entry?.spell_ability ? stats() : undefined;
      return [
        item.data?.limit && `${item.data.limit} ${i18n().perDay}`,
        item.data?.level && `${i18n().castLevel} ${item.data.level}`,
        bonuses?.attack_bonus != null && `${i18n().attack} ${signed(bonuses.attack_bonus)}`,
        bonuses?.save_dc != null && `${i18n().dc} ${bonuses.save_dc}`
      ].filter(Boolean).join(' · ');
    }

    const save = config.abilities[item.dc]?.shortName;
    const components = item.components?.toUpperCase().replaceAll(',', '/');
    return [
      measure(item.time), measure(item.range), measure(item.duration),
      locale().startsWith('ru') ? components?.replace('V', 'В').replace('S', 'С').replace('M', 'М') : components,
      item.hit && stats() && signed(stats().attack_bonus),
      save && `${localize(save, locale()).toUpperCase()} ${stats()?.save_dc ?? ''}`,
      ...(item.effects || []).map((effect) => i18n()[effect] || scale(effect.split(',').at(-1))),
      item.ritual && i18n().ritual,
      item.concentration && i18n().concentration,
      item.data?.limit && `${item.data.limit} ${i18n().perDay}`
    ].filter(Boolean).join(' · ');
  });

  const roll = () => {
    const damage = spell().effects?.find((value) => value.startsWith('damage,'));
    props.onOpenRoll({
      provider: props.character.provider,
      kind: 'attack',
      command: `/check attack "${spell().title}"`,
      title: spell().title,
      bonus: stats().attack_bonus,
      damage: damage ? { formula: scale(damage.split(',').at(-1)), bonus: 0 } : undefined
    });
  };

  const title = () => (
    <span class="dnd-spell-title">
      <span>{spell().title}</span>
      <small>{Number(spell().level) ? `${i18n().level} ${spell().level}` : i18n().cantrip}{props.owner && ` · ${props.owner}`}</small>
      <Show when={details()}><small>{details()}</small></Show>
      <Show when={props.entry?.notes}><small>{props.entry.notes}</small></Show>
    </span>
  );

  return (
    <Show when={!classic() || props.entry?.id} fallback={
      <article class="feat-card">
        <div class="disclosure-card-heading">
          <div class="dnd-spell-summary">{title()}</div>
          {props.actions}
        </div>
      </article>
    }>
      <DisclosureCard
        expanded={expanded()}
        onToggle={() => setExpanded(!expanded())}
        title={title()}
        actions={props.actions}
      >
        <div class="dnd-panel">
          <Show when={spell().hit && stats()?.attack_bonus != null && props.onOpenRoll}>
            <Button size="small" variant="secondary" onClick={roll}>{i18n().attack} {signed(stats().attack_bonus)}</Button>
          </Show>
          <Show when={!classic()}>
            <Show when={!description.loading} fallback={<p class="loading">{i18n().loading}</p>}>
              <div class="markdown-content" innerHTML={scale(description()) || ''} />{/* eslint-disable-line solid/no-innerhtml */}
            </Show>
          </Show>
          <Show when={props.entry?.id}>
            <TextArea rows="2" maxlength="100" label={i18n().notes} value={notes() ?? props.entry.notes ?? ''} onInput={setNotes} />
            <Button size="small" disabled={props.disabled || notes() === undefined || notes() === props.entry.notes} onClick={() => props.onSave(notes())}>
              {i18n().save}
            </Button>
          </Show>
        </div>
      </DisclosureCard>
    </Show>
  );
};
