import { createSignal, createEffect, createMemo, For, Show, Switch, Match, batch } from 'solid-js';

import { ErrorWrapper, Dice, GuideWrapper, createModal, Button, Select } from '../../components';
import daggerheartConfig from '../../data/daggerheart.json';
import { useAppState, useAppLocale } from '../../context';
import { Edit } from '../../assets';
import { modifier, readFromCache, writeToCache, localize } from '../../helpers';
import { fetchTagInfoRequest } from '../../requests/fetchTagInfoRequest';

const DISTANCE_SETTINGS_CACHE_NAME = 'DistanceSettings';
const TRANSLATION = {
  en: {
    attack: 'Attack',
    damage: 'Damage',
    distance: 'Range',
    primary: 'Ready to use',
    additional: 'Reserve',
    showSquares: 'Show square distance',
    showSpaces: 'Show distance in spaces',
    narrative: 'Narrative distance',
    imperial: 'Imperial distance',
    metric: 'Metric distance',
    settings: 'Distance settings',
    daggerheart: {
      'melee': 'Melee',
      'very close': 'V Close',
      'close': 'Close',
      'far': 'Far',
      'very far': 'V Far'
    },
    fallout: {
      close: 'Close',
      medium: 'Medium',
      long: 'Long'
    },
    squares: 'sq',
    spaces: 'sp.',
    feet: 'ft',
    meters: 'm',
    attacks: 'Attks'
  },
  ru: {
    attack: 'Атака',
    damage: 'Урон',
    distance: 'Дист',
    primary: 'Подготовленное',
    additional: 'Запасное',
    showSquares: 'Дистанция в квадратах',
    showSpaces: 'Дистанция в клетках',
    narrative: 'Нарративная дистанция',
    imperial: 'Имперская система',
    metric: 'Метрическая система',
    settings: 'Настройки дистанции',
    daggerheart: {
      'melee': 'Вплотную',
      'very close': 'Близко',
      'close': 'Средне',
      'far': 'Далеко',
      'very far': 'Оч далеко'
    },
    fallout: {
      close: 'Близкая',
      medium: 'Средняя',
      long: 'Дальняя'
    },
    squares: 'кв',
    spaces: 'кл.',
    feet: 'фт',
    meters: 'м',
    attacks: 'Атак'
  },
  es: {
    attack: 'Ataque',
    damage: 'Daño',
    distance: 'rango',
    primary: 'Listo para usar',
    additional: 'Reserva',
    showSquares: 'Mostrar distancia en cuadrados',
    showSpaces: 'Mostrar distancia en espacios',
    narrative: 'Distancia narrativa',
    imperial: 'Sistema imperial',
    metric: 'Sistema métrico',
    settings: 'Configuración de distancia',
    daggerheart: {
      'melee': 'Cuerpo a cuerpo',
      'very close': 'Muy cerca',
      'close': 'Cerca',
      'far': 'Lejos',
      'very far': 'Muy lejos'
    },
    fallout: {
      close: 'Cerca',
      medium: 'Medio',
      long: 'Largo'
    },
    squares: 'cuad',
    spaces: 'esp.',
    feet: 'ft',
    meters: 'm',
    attacks: 'Atqs'
  }
}
const DH_SQUARE_DISTANCES = {
  'melee': 1,
  'very close': 3,
  'close': 6,
  'far': 12,
  'very far': 24
}
const SPECIAL_D20_ATTACKS = ['dnd5', 'dnd2024', 'pathfinder2'];

export const Combat = (props) => {
  const character = () => props.character;

  const [showSettings, setShowSettings] = createSignal(false);
  const [settings, setSettings] = createSignal({});

  const [tagInfo, setTagInfo] = createSignal([]);
  const [lastActiveCharacterId, setLastActiveCharacterId] = createSignal(undefined);

  const { Modal, openModal } = createModal();
  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const readDistanceSettings = async () => {
    const cacheValue = await readFromCache(DISTANCE_SETTINGS_CACHE_NAME);
    setSettings(cacheValue === null || cacheValue === undefined ? {} : JSON.parse(cacheValue));
  }

  createEffect(() => {
    if (lastActiveCharacterId() === character().id) return;

    setLastActiveCharacterId(character().id);
    readDistanceSettings();
  });

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const bonusMapping = createMemo(() => props.mapping ? localize(props.mapping, locale()) : null);

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales[character().provider];
    if (providerLocale && providerLocale.includes(`${locale()}-`)) return providerLocale;
    return locale();
  });

  const distanceOptions = createMemo(() => {
    const result = {}

    if (character().provider === 'daggerheart') result.narrative = i18n().narrative;

    return {
      ...result,
      'showSquares': character().provider === 'dc20' ? i18n().showSpaces : i18n().showSquares,
      'imperial': i18n().imperial,
      'metric': i18n().metric
    };
  });

  const showTagInfo = async (tag, value) => {
    const provider = character().provider === 'dnd5' || character().provider === 'dnd2024' ? 'dnd' : character().provider;
    const result = await fetchTagInfoRequest(appState.accessToken, provider, 'weapon', tag);
    batch(() => {
      openModal();
      setTagInfo([value, result.value]);
    });
  }

  const updateSettings = (value) => {
    const newValue = { ...settings(), [character().provider]: value }
    batch(() => {
      writeToCache(DISTANCE_SETTINGS_CACHE_NAME, JSON.stringify(newValue));
      setSettings(newValue);
    })
  }

  const openAttackRoll = (attack, attackBonus) => {
    const dices = attack.damage.toString().split('+').reduce((acc, item) => {
      if (!item.includes('d')) return acc;

      const parsedItem = item.split('d');
      for (var i = 0; i < parsedItem[0]; i++) {
        acc.push(`D${parsedItem[1]}`)
      }
      return acc;
    }, []);

    if (dices.length > 0) {
      if (SPECIAL_D20_ATTACKS.includes(character().provider)){
        props.openD20Attack(
          `/check attack "${attack.name}"`, attack.name, attackBonus, dices, attack.damage_bonus, 1, attack.tooltips?.deadly, attack.tooltips?.fatal
        );
      } else props.openD20Attack(`/check attack "${attack.name}"`, attack.name, attackBonus, dices, attack.damage_bonus);
    } else {
      props.openD20Test(`/check attack "${attack.name}"`, attack.name, attackBonus);
    }
  }

  const renderAttackDistance = (attack) => {
    const provider = character().provider;
    if (provider === 'daggerheart') {
      if (settings()[provider] === 'narrative' || settings()[provider] === undefined) {
        return i18n().daggerheart[attack.range];
      }
    }

    let distance = attack.distance || attack.range;
    if (!distance) return '';

    // перевод в футы
    if (provider === 'daggerheart') distance = [DH_SQUARE_DISTANCES[attack.range] * 5];
    if (provider === 'pathfinder2') distance = [distance];
    if (provider === 'nimble') distance = [distance * 5];
    if (provider === 'dnd5' || provider === 'dnd2024' || provider === 'cosmere') distance = distance.toString().includes('/') ? distance.split('/').map((item) => parseInt(item)) : [distance];
    if (provider === 'dc20') distance = distance.toString().includes('/') ? distance.split('/').map((item) => parseInt(item) * 5) : [parseInt(distance) * 5];

    const result = distance.map((item) => {
      if (settings()[provider] === 'imperial') return item;
      if (settings()[provider] === 'metric') return item * 0.3;

      return item / 5;
    }).join('/');

    if (settings()[provider] === 'imperial') return `${result} ${i18n().feet}`;
    if (settings()[provider] === 'metric') return `${result} ${i18n().meters}`;

    return `${result} ${provider === 'dc20' ? i18n().spaces : i18n().squares}`;
  }

  const renderFalloutAttackDice = (attack) => {
    const skill = character().skills.find(({ slug }) => attack.kind === slug);
    if (!skill) return '';

    return (
      <Dice
        width="32"
        height="32"
        text={skill.modifier + skill.attribute_modifier}
        onClick={() => props.openAttackRoll(`/check skill "${attack.name}"`, attack.name, skill.modifier + skill.attribute_modifier, (skill.expertise ? skill.modifier : 1), attack.damage, attack.id)}
      />
    )
  }

  const renderFalloutDistance = (attack) => {
    if (!attack.distance) return '';

    return (
      <p class="text-sm">{i18n().fallout[attack.distance]}</p>
    );
  }

  const renderAttacksBox = (title, values) => {
    if (values.length === 0) return <></>;

    return (
      <div class="">
        <h2 class="weapon-title">{title}</h2>
        <div>
          <For each={values}>
            {(attack) =>
              <div class="weapon-item">
                <div class="weapon-item-header">
                  <p class="weapon-item-name">{attack.name}</p>
                  <div class="weapon-item-stats">
                    <Switch
                      fallback={
                        <>
                          <div class="weapon-damage">
                            <Show when={character().provider === 'daggerheart' && attack.trait}>
                              <span class="weapon-damage-trait">
                                {attack.trait === 'spellcast' ? 'SPL' : localize(daggerheartConfig.traits[attack.trait].shortName, currentLocale())}
                              </span>
                            </Show>
                            <Dice width="28" height="28" text={modifier(attack.attack_bonus)} onClick={() => openAttackRoll(attack, attack.attack_bonus)} />
                            <Show when={attack.thrown_attack_bonus}>
                              <span> / </span>
                              <Dice width="28" height="28" text={modifier(attack.thrown_attack_bonus)} onClick={() => openAttackRoll(attack, attack.thrown_attack_bonus)} />
                            </Show>
                          </div>
                          <p>{attack.damage}{attack.damage_bonus !== 0 ? modifier(attack.damage_bonus) : ''}</p>
                          <p class="text-sm">{renderAttackDistance(attack)}</p>
                        </>
                      }
                    >
                      <Match when={character().provider === 'fallout'}>
                        <div class="weapon-damage gap-x-2">
                          {renderFalloutAttackDice(attack)}
                          <Dice type="D6" width="32" height="32" text={attack.damage} />
                          {renderFalloutDistance(attack)}
                        </div>
                      </Match>
                      <Match when={character().provider === 'cthulhu7'}>
                        <>
                          <div class="weapon-damage">
                            <Dice
                              width="28"
                              height="28"
                              text={attack.attack_bonus}
                              onClick={() => props.openCthulhuTest(`/check skill "${attack.slug}"`, attack.name, attack.attack_bonus)}
                            />
                          </div>
                          <p>{attack.damage}{attack.damage_bonus ? `${attack.damage_bonus > 0 ? '+' : ''}${attack.damage_bonus}` : ''}</p>
                          <p class="text-sm">{attack.distance}</p>
                          <p class="text-xs">{i18n().attacks} {attack.attacks}</p>
                        </>
                      </Match>
                      <Match when={character().provider === 'nimble'}>
                        <>
                          <div class="weapon-damage">
                            <Dice
                              width="28"
                              height="28"
                              text={`${attack.attack || attack.damage}${attack.damage_bonus > 0 ? '+' : ''}${attack.damage_bonus === 0 ? '' : attack.damage_bonus}`}
                              onClick={() => props.openD20Test('/nimbleAttack', attack.name, attack.attack || attack.damage, attack.damage_bonus, attack.attack ? attack.damage : null, attack.critable, Object.keys(attack.tags || {}).includes('vicious'))}
                            />
                          </div>
                          <p class="text-sm">{renderAttackDistance(attack)}</p>
                        </>
                      </Match>
                    </Switch>
                  </div>
                </div>
                <Show when={attack.tags && Object.keys(attack.tags).length > 0}>
                  <div class="weapon-tags">
                    <For each={Object.entries(attack.tags)}>
                      {([tag, value]) =>
                        <p class="tag" onClick={() => showTagInfo(tag, value)}>{value}</p>
                      }
                    </For>
                    <Show when={attack.modifiers && Object.keys(attack.modifiers).length > 0 && bonusMapping()}>
                      <For each={Object.entries(attack.modifiers)}>
                        {([slug, value]) =>
                          <Show when={bonusMapping()[slug]}>
                            <p class="tag">{bonusMapping()[slug]} {value > 0 ? `+${value}` : value}</p>
                          </Show>
                        }
                      </For>
                    </Show>
                  </div>
                </Show>
                <Show when={attack.features_text && attack.features_text.length > 0}>
                  <For each={attack.features_text}>
                    {(features_text) =>
                      <p
                        class="feat-markdown text-xs! mt-1"
                        innerHTML={features_text} // eslint-disable-line solid/no-innerhtml
                      />
                    }
                  </For>
                </Show>
                <Show when={attack.features && attack.features.length > 0}>
                  <For each={attack.features}>
                    {(feature) =>
                      <p
                        class="feat-markdown text-xs! weapon-features"
                        innerHTML={feature} // eslint-disable-line solid/no-innerhtml
                      />
                    }
                  </For>
                </Show>
                <Show when={attack.notes}>
                  <p class="equipment-item-notes">{attack.notes}</p>
                </Show>
              </div>
            }
          </For>
        </div>
      </div>
    );
  }

  return (
    <ErrorWrapper payload={{ character_id: character().id, key: 'Combat' }}>
      <GuideWrapper character={character()}>
        <div class="blockable blockable-padding relative flex flex-col gap-4">
          <Show when={showSettings()}>
            <div class="">
              <Select
                containerClassList="weapon-settings-select"
                labelText={i18n().settings}
                items={distanceOptions()}
                selectedValue={settings()[character().provider]}
                onSelect={updateSettings}
              />
            </div>
          </Show>
          {renderAttacksBox(i18n().primary, character().attacks.filter((item) => item.ready_to_use))}
          {renderAttacksBox(i18n().additional, character().attacks.filter((item) => !item.ready_to_use))}
          <Show when={character().provider !== 'cthulhu7'}>
            <Button default classList="weapon-settings min-w-6 min-h-6" onClick={() => setShowSettings(!showSettings())}><Edit /></Button>
          </Show>
        </div>
        <Modal classList="md:max-w-md!">
          <p class="mb-3 text-xl">{tagInfo()[0]}</p>
          <p class="text-sm">{tagInfo()[1]}</p>
        </Modal>
      </GuideWrapper>
    </ErrorWrapper>
  );
}
