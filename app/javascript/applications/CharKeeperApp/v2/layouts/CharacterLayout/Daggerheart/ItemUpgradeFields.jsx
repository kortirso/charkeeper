import { createMemo, For, Show } from 'solid-js';

import { Select } from '../../../components';
import { useAppLocale } from '../../../context';
import config from '../../../data/daggerheart.json';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    armor_stone: 'Armor stone',
    charm: 'Charm',
    gem: 'Gem',
    noUpgrade: 'Without this upgrade',
    stone: 'Weapon stone',
    trait: 'Attack trait'
  },
  ru: {
    armor_stone: 'Камень для брони',
    charm: 'Чары',
    gem: 'Самоцвет',
    noUpgrade: 'Без этого улучшения',
    stone: 'Камень для оружия',
    trait: 'Характеристика атаки'
  },
  es: {
    armor_stone: 'Piedra de armadura',
    charm: 'Encanto',
    gem: 'Gema',
    noUpgrade: 'Sin esta mejora',
    stone: 'Piedra de arma',
    trait: 'Rasgo de ataque'
  }
};

export const DaggerheartItemUpgradeFields = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const upgrades = () => props.value.upgrades || {};
  const upgradeItems = () => (props.equipment || []).filter((item) => item.kind === 'upgrade');

  const availableTypes = createMemo(() => {
    if (props.item.kind === 'armor') return ['armor_stone'];
    if (['primary weapon', 'secondary weapon'].includes(props.item.kind)) return ['charm', 'stone', 'gem'];

    return [];
  });

  const optionsFor = (type) => Object.fromEntries([
    ['none', i18n().noUpgrade],
    ...upgradeItems()
      .filter((item) => item.info?.type === type)
      .map((item) => [item.item_id, item.name])
  ]);

  const selectedItem = (type) => upgradeItems().find((item) => item.item_id === upgrades()[type]);

  const changeUpgrade = (type, value) => {
    const next = { ...upgrades() };
    if (value === 'none') delete next[type];
    else next[type] = value;

    props.onChange({ ...props.value, upgrades: next });
  };

  return (
    <Show when={availableTypes().length > 0}>
      <div class="daggerheart-item-upgrades">
        <For each={availableTypes()}>
          {(type) =>
            <div class="daggerheart-item-upgrade-field">
              <Select
                label={i18n()[type]}
                options={optionsFor(type)}
                value={upgrades()[type] || 'none'}
                onChange={(value) => changeUpgrade(type, value)}
              />
              <Show when={selectedItem(type)?.info?.feature}>
                <p>{localize(selectedItem(type).info.feature, locale())}</p>
              </Show>
              <Show when={type === 'gem' && selectedItem(type)?.info?.trait}>
                <p>{i18n().trait}: {localize(config.traits[selectedItem(type).info.trait]?.name, locale())}</p>
              </Show>
            </div>
          }
        </For>
      </div>
    </Show>
  );
};
