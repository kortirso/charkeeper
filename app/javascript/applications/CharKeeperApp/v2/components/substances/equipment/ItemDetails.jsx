import { createMemo, createResource, For, Show } from 'solid-js';

import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { itemPrice, itemProperties } from './itemProperties';
import { fetchItemDetailsRequest } from './api';

const TRANSLATION = {
  en: {
    level: 'Level',
    tier: 'Tier',
    price: 'Price',
    weight: 'Weight',
    light: 'Light',
    type: 'Type',
    damage: 'Damage',
    range: 'Range',
    hands: 'Hands',
    trait: 'Trait',
    stealth: 'Stealth',
    disadvantage: 'Disadvantage',
    armor: 'Armor class',
    score: 'Armor score',
    thresholds: 'Damage thresholds',
    strength: 'Strength requirement',
    dexterity: 'Dexterity cap',
    skill: 'Skill',
    group: 'Group',
    style: 'Weapon style',
    mastery: 'Mastery',
    attacks: 'Attacks',
    damageBonus: 'Damage bonus',
    spellcast: 'Spellcast trait',
    alternative: 'Alternative attack',
    reach: 'Reach',
    load: 'Reload',
    oneHanded: 'Strength for one hand',
    defense: 'Defense',
    max: 'up to',
    skillPenalty: 'Check penalty',
    speedPenalty: 'Speed penalty',
    deflect: 'Deflect',
    expert: 'With expertise',
    effects: 'Damage effects',
    qualities: 'Qualities',
    rate: 'Fire rate',
    rarity: 'Rarity',
    precisionDefense: 'Precision defense',
    areaDefense: 'Area defense',
    spellAttack: 'Spell attack',
    spellCheck: 'Spell check',
    speed: 'Ground speed',
    feature: 'Feature',
    feet: 'ft',
    meters: 'm',
    tags: 'Properties'
  },
  ru: {
    level: 'Уровень',
    tier: 'Ранг',
    price: 'Цена',
    weight: 'Вес',
    light: 'Лёгкий',
    type: 'Тип',
    damage: 'Урон',
    range: 'Дальность',
    hands: 'Руки',
    trait: 'Характеристика',
    stealth: 'Скрытность',
    disadvantage: 'Помеха',
    armor: 'Класс брони',
    score: 'Очки брони',
    thresholds: 'Пороги урона',
    strength: 'Требование к силе',
    dexterity: 'Предел ловкости',
    skill: 'Навык',
    group: 'Группа',
    style: 'Стиль оружия',
    mastery: 'Мастерство',
    attacks: 'Атаки',
    damageBonus: 'Бонус урона',
    spellcast: 'Заклинательная характеристика',
    alternative: 'Альтернативная атака',
    reach: 'Досягаемость',
    load: 'Перезарядка',
    oneHanded: 'Сила для хвата одной рукой',
    defense: 'Защита',
    max: 'не более',
    skillPenalty: 'Штраф к проверкам',
    speedPenalty: 'Штраф к скорости',
    deflect: 'Отражение',
    expert: 'При владении',
    effects: 'Эффекты урона',
    qualities: 'Качества',
    rate: 'Скорострельность',
    rarity: 'Редкость',
    precisionDefense: 'Точечная защита',
    areaDefense: 'Площадная защита',
    spellAttack: 'Атака заклинанием',
    spellCheck: 'Проверка заклинания',
    speed: 'Скорость на земле',
    feature: 'Особенность',
    feet: 'фт',
    meters: 'м',
    tags: 'Свойства'
  },
  es: {
    level: 'Nivel',
    tier: 'Rango',
    price: 'Precio',
    weight: 'Peso',
    light: 'Ligero',
    type: 'Tipo',
    damage: 'Daño',
    range: 'Alcance',
    hands: 'Manos',
    trait: 'Atributo',
    stealth: 'Sigilo',
    disadvantage: 'Desventaja',
    armor: 'Clase de armadura',
    score: 'Puntuación de armadura',
    thresholds: 'Umbrales de daño',
    strength: 'Requisito de fuerza',
    dexterity: 'Límite de destreza',
    skill: 'Habilidad',
    group: 'Grupo',
    style: 'Estilo de arma',
    mastery: 'Maestría',
    attacks: 'Ataques',
    damageBonus: 'Bonificación de daño',
    spellcast: 'Atributo de conjuro',
    alternative: 'Ataque alternativo',
    reach: 'Alcance cuerpo a cuerpo',
    load: 'Recarga',
    oneHanded: 'Fuerza para una mano',
    defense: 'Defensa',
    max: 'máximo',
    skillPenalty: 'Penalizador a pruebas',
    speedPenalty: 'Penalizador a velocidad',
    deflect: 'Desvío',
    expert: 'Con pericia',
    effects: 'Efectos de daño',
    qualities: 'Cualidades',
    rate: 'Cadencia de fuego',
    rarity: 'Rareza',
    precisionDefense: 'Defensa de precisión',
    areaDefense: 'Defensa de área',
    spellAttack: 'Ataque de conjuro',
    spellCheck: 'Prueba de conjuro',
    speed: 'Velocidad terrestre',
    feature: 'Rasgo',
    feet: 'pies',
    meters: 'm',
    tags: 'Propiedades'
  }
};

const WIDE_PROPERTIES = ['tags', 'expert', 'alternative', 'feature', 'effects', 'qualities'];

export const isLightBulk = (data) => data?.weight === 0 || data?.light_bulk === true
  || ['l', 'л', 'light', 'лёгкий', 'легкий'].includes(String(data?.weight).toLowerCase());

export const itemWeight = (data, pathfinder, labels) => pathfinder && isLightBulk(data) ? labels.light : data.weight;

export const ItemDetails = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();
  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [details] = createResource(
    () => props.item.item_id || props.item.id,
    (id) => fetchItemDetailsRequest(appState.accessToken, id)
  );

  const rows = createMemo(() => {
    const variant = appState.providerLocales?.[props.provider];
    const language = variant?.startsWith(`${locale()}-`) ? variant : locale();
    const { data = {} } = props.item;

    return Object.entries({
      level: data.level,
      tier: props.item.info?.tier,
      price: itemPrice(props.item, props.provider, language),
      weight: data.weight == null ? undefined : itemWeight(data, props.provider === 'pathfinder2', i18n()),
      ...itemProperties(props.item, props.provider, language, i18n(), props.skills)
    }).filter(([, value]) => value != null && value !== '' && typeof value !== 'object');
  });

  return (
    <div class={props.embedded ? 'equipment-item-details' : 'equipment-sheet-content'} aria-busy={details.loading}>
      <Show when={details()?.value}>
        <div class="markdown-content" innerHTML={details().value} />{/* eslint-disable-line solid/no-innerhtml */}
      </Show>
      <dl class="equipment-detail-list">
        <For each={rows()}>
          {([key, value]) =>
            <div classList={{ 'equipment-detail-wide': WIDE_PROPERTIES.includes(key) }}>
              <dt>{i18n()[key]}</dt>
              <dd>{value}</dd>
            </div>
          }
        </For>
      </dl>
      <For each={details()?.features?.filter(Boolean)}>
        {(feature) => <div class="markdown-content" innerHTML={feature} /> /* eslint-disable-line solid/no-innerhtml */}
      </For>
    </div>
  );
};
