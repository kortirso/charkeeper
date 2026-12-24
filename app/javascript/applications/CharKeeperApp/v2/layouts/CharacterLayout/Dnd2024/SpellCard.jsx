import { createMemo, createResource, createSignal, Show } from 'solid-js';

import { Button, DisclosureCard, TextArea } from '../../../components';
import { useAppState } from '../../../context';
import { localize, signed } from '../../../helpers';
import config from '../../../data/dnd2024.json';
import { useDndLocale } from '../Dnd5/locale';
import { fetchSpellDescription } from './api';

const TRANSLATION = {
  en: {
    level: 'Level',
    cantrip: 'Cantrip',
    attack: 'Spell attack',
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
  
  const [description] = createResource(
    () => expanded() && spell().id,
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
      provider: 'dnd2024',
      kind: 'attack',
      command: `/check attack "${spell().title}"`,
      title: spell().title,
      bonus: stats().attack_bonus,
      damage: damage ? { formula: scale(damage.split(',').at(-1)), bonus: 0 } : undefined
    });
  };

  return (
    <DisclosureCard
      expanded={expanded()}
      onToggle={() => setExpanded(!expanded())}
      title={
        <span class="dnd-spell-title">
          <span>{spell().title}</span>
          <small>{Number(spell().level) ? `${i18n().level} ${spell().level}` : i18n().cantrip}{props.owner && ` · ${props.owner}`}</small>
          <small>{details()}</small>
          <Show when={props.entry?.notes}><small>{props.entry.notes}</small></Show>
        </span>
      }
      actions={props.actions}
    >
      <div class="dnd-panel">
        <Show when={spell().hit && stats()?.attack_bonus != null && props.onOpenRoll}>
          <Button size="small" variant="secondary" onClick={roll}>{i18n().attack} {signed(stats().attack_bonus)}</Button>
        </Show>
        <Show when={!description.loading} fallback={<p class="loading">{i18n().loading}</p>}>
          <div class="markdown-content" innerHTML={scale(description()) || ''} />{/* eslint-disable-line solid/no-innerhtml */}
        </Show>
        <Show when={props.entry?.id}>
          <TextArea rows="2" maxlength="100" label={i18n().notes} value={notes() ?? props.entry.notes ?? ''} onInput={setNotes} />
          <Button size="small" disabled={props.disabled || notes() === undefined || notes() === props.entry.notes} onClick={() => props.onSave(notes())}>
            {i18n().save}
          </Button>
        </Show>
      </div>
    </DisclosureCard>
  );
};
