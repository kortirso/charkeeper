import { For } from 'solid-js';

import { ErrorWrapper, GuideWrapper, Dice } from '../../../../components';
import { useAppLocale } from '../../../../context';
import { modifier, localize } from '../../../../helpers';

const TRANSLATION = {
  en: {
    combatMastery: 'Combat mastery',
    saveDc: 'Save DC',
    initiative: 'Initiative',
    precision: 'PD',
    area: 'AD',
    attack: 'Attack',
    spell_check: 'Spell',
    martial_check: 'Martial'
  },
  ru: {
    combatMastery: 'Мастерство',
    saveDc: 'Спас',
    initiative: 'Инициатива',
    precision: 'ТЗ',
    area: 'ПЗ',
    attack: 'Атаки',
    spell_check: 'Проверка заклинания',
    martial_check: 'Проверка ближнего боя'
  },
  es:{
    combatMastery: 'Maestría',
    saveDc: 'CD de salvación',
    initiative: 'Iniciativa',
    precision: 'PD',
    area: 'AD',
    attack: 'Ataque',
    spell_check: 'Conjuro',
    martial_check: 'Marcial'
  }
}

export const Dc20CombatStatic = (props) => {
  const character = () => props.character;

  const [locale] = useAppLocale();

  return (
    <ErrorWrapper payload={{ character_id: character().id, key: 'Dc20CombatStatic' }}>
      <GuideWrapper character={character()}>
        <div class="character-info-block">
          <div class="grid grid-cols-1 gap-2">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
              <For
                each={[
                  { label: 'combatMastery', value: character().combat_mastery },
                  { label: 'saveDc', value: character().save_dc },
                  { label: 'precision', value: character().precision_defense.default },
                  { label: 'area', value: character().area_defense.default },
                ]}
              >
                {(item) =>
                  <div>
                    <p class="stat-title px-4 emd:px-0">{localize(TRANSLATION, locale())[item.label]}</p>
                    <div class="dc20-stat-value-box">
                      <p class="dc20-stat-value">{item.value}</p>
                    </div>
                  </div>
                }
              </For>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
              <For
                each={[
                  { label: 'initiative', value: character().initiative },
                  { label: 'attack', value: character().attack },
                  { label: 'spell_check', value: character().spell_check, slug: 'attack' },
                  { label: 'martial_check', value: character().martial_check, slug: 'attack' }
                ]}
              >
                {(item) =>
                  <div>
                    <p class="stat-title">{localize(TRANSLATION, locale())[item.label]}</p>
                    <div class="dc20-stat-value-box">
                      <p class="dc20-stat-value">
                        <Dice
                          text={modifier(item.value)}
                          onClick={() => props.openD20Test(`/check ${item.slug || item.label} self`, localize(TRANSLATION, locale())[item.label], item.value)}
                        />
                      </p>
                    </div>
                  </div>
                }
              </For>
            </div>
          </div>
        </div>
      </GuideWrapper>
    </ErrorWrapper>
  );
}
