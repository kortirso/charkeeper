import { createEffect, createMemo, createSignal, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { fetchBonusesRequest } from '../bonuses/api';
import { createItemUpgradeRequest } from './api';

const TRANSLATION = {
  en: {
    bonus: 'Bonus from character',
    name: 'New item name',
    noBonus: 'Without bonus',
    save: 'Upgrade item',
    warning: 'The selected character bonus will be deactivated.'
  },
  ru: {
    bonus: 'Бонус персонажа',
    name: 'Новое название предмета',
    noBonus: 'Без бонуса',
    save: 'Улучшить предмет',
    warning: 'Выбранный бонус персонажа будет выключен.'
  },
  es: {
    bonus: 'Bonificación del personaje',
    name: 'Nuevo nombre del objeto',
    noBonus: 'Sin bonificación',
    save: 'Mejorar objeto',
    warning: 'La bonificación seleccionada del personaje se desactivará.'
  }
};

export const ItemUpgrade = (props) => {
  const [bonuses, setBonuses] = createSignal(undefined);
  const [name, setName] = createSignal('');
  const [bonusId, setBonusId] = createSignal('none');
  const [extraValues, setExtraValues] = createSignal({});
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const mapping = createMemo(() => localize(props.mapping, locale()));

  createEffect(() => {
    props.item.id;
    setName(props.item.name || '');
    setBonusId('none');
    setExtraValues({});

    fetchBonusesRequest(appState.accessToken, props.character.provider, props.character.id).then((result) => {
      if (result.bonuses) setBonuses(result.bonuses);
    });
  });

  const bonusOptions = createMemo(() => Object.fromEntries([
    ['none', i18n().noBonus],
    ...(bonuses() || []).map((bonus) => [bonus.id, {
      label: bonus.comment,
      description: Object.entries(bonus.value || {})
        .map(([key, values]) => `${mapping()[key] || key}: ${values.value}`)
        .join(', ')
    }])
  ]));

  const hasExtraValues = () => Object.values(extraValues()).some((value) => {
    if (value && typeof value === 'object') return Object.keys(value).length > 0;
    return value !== undefined && value !== null && value !== '';
  });

  const canSubmit = () => name().trim() && (bonusId() !== 'none' || hasExtraValues()) && !pending();

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit()) return;

    setPending(true);
    const result = await createItemUpgradeRequest(
      appState.accessToken,
      props.character.provider,
      props.character.id,
      props.item.id,
      {
        state: props.state,
        name: name().trim(),
        bonus_id: bonusId() === 'none' ? undefined : bonusId(),
        ...extraValues()
      }
    );

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        setPending(false);
        props.onComplete(result.item);
      },
      function() {
        setPending(false);
      }
    );
  };

  return (
    <form class="item-upgrade-form" onSubmit={submit}>
      <Input
        label={i18n().name}
        maxlength="50"
        value={name()}
        onInput={setName}
        required
      />
      <Show when={bonuses()} fallback={<div class="loading">…</div>}>
        <Select
          label={i18n().bonus}
          options={bonusOptions()}
          value={bonusId()}
          searchable
          onChange={setBonusId}
        />
      </Show>
      <Show when={bonusId() !== 'none'}>
        <p class="item-upgrade-warning">{i18n().warning}</p>
      </Show>
      <Show when={props.extraComponent}>
        <Dynamic
          component={props.extraComponent}
          item={props.item}
          equipment={props.equipment}
          value={extraValues()}
          onChange={setExtraValues}
        />
      </Show>
      <div class="form-actions">
        <Button type="submit" disabled={!canSubmit()}>{i18n().save}</Button>
      </div>
    </form>
  );
};
