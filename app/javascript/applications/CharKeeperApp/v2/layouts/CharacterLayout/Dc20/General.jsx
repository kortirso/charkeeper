import { batch, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, CharacterAttributes, CharacterIdentity, Conditions, Dc20Skills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    pointBuy: 'Point buy',
    standard: 'Standard array',
    roll: 'Roll 4 × (1d6 − 3)',
    swap: 'Select two attributes to swap their values. Spend the remaining points below.',
    insurance: 'If your highest roll is still below 3 after spending two points, you can move points to it from another attribute.',
    reroll: 'If the total stays below 2, ask your GM about rerolling.',
    passive: 'Passive scores',
    finish: 'Starting points left',
    checklist: 'Choose class features, maneuvers and spells where applicable. Add your starting gear and gold in Equipment. Use Notes for your background and goals.',
    skills: 'Skills',
    trades: 'Trades',
    languages: 'Languages',
    ancestry: 'Ancestry',
    abilities: 'Attributes',
    attributePoints: 'Attribute points left',
    prime: 'Prime',
    save: 'Save',
    savePoints: 'Save points left',
    releasePoints: 'Free up save points before lowering Charisma.'
  },
  ru: {
    pointBuy: 'Покупка за очки',
    standard: 'Стандартный набор',
    roll: 'Бросить 4 × (1к6 − 3)',
    swap: 'Выберите две характеристики, чтобы поменять их значения местами. Распределите оставшиеся очки ниже.',
    insurance: 'Если после распределения двух очков наибольшее значение ниже 3, в него можно перенести очки из другой характеристики.',
    reroll: 'Если сумма останется ниже 2, обсудите переброс с мастером.',
    passive: 'Пассивные показатели',
    finish: 'Остатки стартовых очков',
    checklist: 'Выберите классовые черты, доступные приёмы и заклинания. Добавьте стартовые вещи и золото в «Экипировке». Предысторию и цели можно записать в «Заметках».',
    skills: 'Навыки',
    trades: 'Ремёсла',
    languages: 'Языки',
    ancestry: 'Происхождение',
    abilities: 'Характеристики',
    attributePoints: 'Осталось очков характеристик',
    prime: 'Основная',
    save: 'Спас',
    savePoints: 'Осталось очков спасов',
    releasePoints: 'Перед снижением харизмы освободите очки спасов.'
  },
  es: {
    pointBuy: 'Compra por puntos',
    standard: 'Valores estándar',
    roll: 'Tirar 4 × (1d6 − 3)',
    swap: 'Elige dos atributos para intercambiar sus valores. Reparte los puntos restantes abajo.',
    insurance: 'Si tras gastar dos puntos el valor más alto es menor que 3, puedes transferirle puntos de otro atributo.',
    reroll: 'Si el total sigue por debajo de 2, consulta con el DJ si puedes repetir la tirada.',
    passive: 'Valores pasivos',
    finish: 'Puntos iniciales restantes',
    checklist: 'Elige rasgos de clase, maniobras y conjuros disponibles. Añade equipo y oro iniciales en Equipo. Anota tu historia y objetivos en Notas.',
    skills: 'Habilidades',
    trades: 'Oficios',
    languages: 'Idiomas',
    ancestry: 'Linaje',
    abilities: 'Características',
    attributePoints: 'Puntos de atributo restantes',
    prime: 'Principal',
    save: 'Salvación',
    savePoints: 'Puntos de salvación disponibles',
    releasePoints: 'Libera puntos de salvación antes de reducir el carisma.'
  }
};

export const Dc20General = (props) => {
  const [locale] = useAppLocale();
  const [rolled, setRolled] = createSignal(false);
  const [base, setBase] = createSignal();
  const [first, setFirst] = createSignal();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const description = createMemo(() => props.character.ancestries
    ?.map((ancestry) => config.ancestries[ancestry]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));

  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

  const checkBonus = (slug) => props.character.modified_abilities[slug] - (props.character.conditions_v2?.exhaustion || 0);
  const assigned = (values) => Object.values(values).reduce((sum, value) => sum + value, 0);
  const remaining = (draft) => props.character.save_points + assigned(props.character.save_bonuses) - assigned(draft);
  const minimumCharisma = () => props.character.abilities.cha - props.character.save_points;

  const rolls = createMemo(() => rolled() && base() ? Object.values(base()) : undefined);
  const starting = () => props.character.guide_step === 1 && props.character.level === 1;
  const balance = (draft) => props.character.attribute_points + assigned(props.character.abilities)
    - assigned(draft) + (rolls() ? assigned(rolls()) - 2 : 0);

  const resetMethod = () => batch(() => {
    setRolled(false);
    setBase();
    setFirst();
  });

  const start = (setDraft, values, isRoll = false) => batch(() => {
    const entries = Object.fromEntries(items().map(({ slug }, index) => [slug, values[index]]));
    setFirst();
    setBase(entries);
    setRolled(isRoll);
    setDraft(entries);
  });

  const swap = (slug, draft, setDraft) => {
    const other = first();
    if (!other) return setFirst(slug);

    const exchange = (values) => ({ ...values, [slug]: values[other], [other]: values[slug] });
    batch(() => {
      setBase(exchange(base()));
      setDraft(exchange(draft()));
      setFirst();
    });
  };

  const methods = (draft, setDraft) => (
    <div class="dc20-panel">
      <div class="dc20-attribute-methods">
        <Button size="small" variant="secondary" onClick={() => { resetMethod(); setDraft({ ...props.character.abilities }); }}>
          {i18n().pointBuy}
        </Button>
        <Button size="small" variant="secondary" onClick={() => start(setDraft, [3, 1, 0, -2])}>{i18n().standard}</Button>
        <Button size="small" variant="secondary" onClick={() => start(setDraft, Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) - 2), true)}>
          {i18n().roll}
        </Button>
      </div>
      <Show when={base()}>
        <p class="dc20-detail">{i18n().swap}</p>
        <div class="dc20-attribute-methods">
          <For each={items()}>
            {({ slug, name }) =>
              <Button size="small" variant={first() === slug ? 'primary' : 'secondary'} onClick={() => swap(slug, draft, setDraft)}>
                {name} {base()?.[slug]}
              </Button>
            }
          </For>
        </div>
        <Show when={rolls()}>
          <p class="dc20-detail">{i18n().insurance}</p>
          <Show when={assigned(rolls() || []) < 0}><p class="dc20-detail">{i18n().reroll}</p></Show>
        </Show>
      </Show>
    </div>
  );

  const canDecrease = (value, slug, draft) => {
    if (slug === 'cha' && value <= minimumCharisma()) return false;
    if (value > (base()?.[slug] ?? -2)) return true;
    if (!rolls() || Math.max(...rolls()) >= 3) return false;

    const highest = Math.max(...Object.values(draft));
    const otherPrime = Object.entries(draft).some(([key, score]) => key !== slug && score === highest);
    return value > -2 && highest < 3 && otherPrime && balance(draft) === 0;
  };

  const transferred = (draft) => rolls() && Object.entries(draft).some(([key, score]) => score < base()?.[key]);
  const canIncrease = (value, slug, draft) => {
    if (value >= props.character.attribute_limit || balance(draft) <= 0) return false;
    return !transferred(draft) || value < base()?.[slug] || value === Math.max(...Object.values(draft));
  };

  const canSave = (draft) => {
    if (draft.cha < minimumCharisma()) return false;
    if (transferred(draft)) return balance(draft) === 0 && Math.max(...Object.values(draft)) > Math.max(...rolls());
    return !starting() || balance(draft) >= 0;
  };

  const pointsLeft = (draft) => {
    const notice = `${i18n().attributePoints}: ${balance(draft)}`;
    if (minimumCharisma() > -2 && draft.cha <= minimumCharisma()) return `${notice} · ${i18n().releasePoints}`;

    return notice;
  };

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modified_abilities || {}}
        gridClass="character-stat-grid-four"
        hint={`${i18n().attributePoints}: ${props.character.attribute_points}`}
        editorNotice={pointsLeft}
        editorTools={starting() ? methods : undefined}
        onStartEdit={resetMethod}
        buildPayload={(abilities) => ({ abilities, ...(rolls() ? { starting_rolls: rolls() } : {}) })}
        canSave={canSave}
        canDecrease={canDecrease}
        canIncrease={canIncrease}
        scenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: checkBonus(slug),
          initialAdvantage: -props.character.equipment_penalty,
          maxAdvantage: 10
        })}
        derivedItems={[
          {
            name: i18n().prime,
            value: props.character.modified_abilities?.prime,
            scenario: {
              provider: 'dc20',
              command: '/check attr prime',
              title: i18n().prime,
              bonus: checkBonus('prime'),
              initialAdvantage: -props.character.equipment_penalty,
              maxAdvantage: 10
            }
          }
        ]}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <CharacterAttributes
        character={props.character}
        title={i18n().save}
        items={items()}
        values={props.character.save_bonuses}
        displayValues={props.character.attribute_saves}
        field="save_bonuses"
        gridClass="character-stat-grid-four"
        hint={`${i18n().savePoints}: ${props.character.save_points}`}
        editorNotice={(draft) => `${i18n().savePoints}: ${remaining(draft)}`}
        canDecrease={(value) => value > 0}
        canIncrease={(value, _, draft) => value < 3 && remaining(draft) > 0}
        scenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(config.abilities[slug].name, locale())}`,
          bonus: props.character.attribute_saves?.[slug],
          initialAdvantage: props.character.save_advantages?.[slug],
          maxAdvantage: 10
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <details class="dc20-option-group" open>
        <summary>{i18n().passive}</summary>
        <div class="dc20-option-group-content">
          <For each={props.character.skills.filter((item) => ['awareness', 'insight', 'investigation', 'stealth'].includes(item.slug))}>
            {(item) => <div class="dc20-option-row"><span>{item.name}</span><strong>{10 + item.modifier}</strong></div>}
          </For>
        </div>
      </details>
      <Show when={props.character.level === 1}>
        <details class="dc20-option-group">
          <summary>{i18n().finish}</summary>
          <div class="dc20-option-group-content">
            <For each={Object.entries({ attribute: 'abilities', save: 'save', skill: 'skills', trade: 'trades', language: 'languages', ancestry: 'ancestry' })}>
              {([key, label]) =>
                <div class="dc20-option-row">
                  <span>{i18n()[label]}</span>
                  <strong>{props.character[key + '_points']}</strong>
                </div>
              }
            </For>
            <p class="dc20-detail">{i18n().checklist}</p>
          </div>
        </details>
      </Show>
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <Dc20Skills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
