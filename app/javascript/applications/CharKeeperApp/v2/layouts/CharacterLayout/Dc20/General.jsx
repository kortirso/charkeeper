import { batch, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, CharacterAttributes, CharacterIdentity, CharacterKeyStats, Conditions, Dc20Skills, SectionHeading } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize, signed } from '../../../helpers';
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
    combatMastery: 'Combat mastery',
    tier: 'Tier',
    size: 'Size',
    breath: 'Breath',
    save: 'Save',
    saveBonus: 'Save bonus',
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
    combatMastery: 'Боевое мастерство',
    tier: 'Ранг',
    size: 'Размер',
    breath: 'Задержка дыхания',
    save: 'Спас',
    saveBonus: 'Бонус спаса',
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
    combatMastery: 'Maestría de combate',
    tier: 'Grado',
    size: 'Tamaño',
    breath: 'Aliento',
    save: 'Salvación',
    saveBonus: 'Bono de salvación',
    savePoints: 'Puntos de salvación disponibles',
    releasePoints: 'Libera puntos de salvación antes de reducir el carisma.'
  }
};

export const Dc20General = (props) => {
  const [locale] = useAppLocale();
  const [rolled, setRolled] = createSignal(false);
  const [base, setBase] = createSignal();
  const [first, setFirst] = createSignal();
  const [saveBonuses, setSaveBonuses] = createSignal({});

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

  const primarySlug = createMemo(() => {
    const values = props.character.modified_abilities;
    const highest = Math.max(...items().map(({ slug }) => values[slug]));
    return items().find(({ slug }) => values[slug] === highest)?.slug;
  });

  const passiveStats = createMemo(() => [
    ...props.character.skills
      .filter(({ slug }) => ['awareness', 'insight', 'investigation', 'stealth'].includes(slug))
      .map(({ name, modifier }) => ({ name, value: 10 + modifier })),
    { name: i18n().combatMastery, value: props.character.combat_mastery },
    { name: i18n().tier, value: props.character.tier },
    { name: i18n().size, value: localize(config.sizes[props.character.size]?.name || {}, locale()) },
    { name: i18n().breath, value: props.character.breath }
  ]);

  const checkBonus = (slug) => props.character.modified_abilities[slug] - (props.character.conditions_v2?.exhaustion || 0);
  const assigned = (values) => Object.values(values).reduce((sum, value) => sum + value, 0);
  const minimumCharisma = () => assigned(saveBonuses()) - 2;
  const savePoints = (draft) => draft.cha - minimumCharisma();

  const editAttributes = () => {
    resetMethod();
    setSaveBonuses({ ...props.character.save_bonuses });
  };

  const updateSave = (slug, amount) => setSaveBonuses((current) => ({ ...current, [slug]: amount }));

  const saveEditor = (item, draft) => {
    const bonus = () => saveBonuses()[item.slug] ?? 0;
    const label = () => `${i18n().saveBonus} · ${item.name}`;

    return (
      <div class="dc20-save-editor">
        <span>{i18n().saveBonus}</span>
        <div class="character-attribute-controls">
          <button type="button" class="stepper-button" aria-label={`− ${label()}`}
            disabled={bonus() <= 0} onClick={() => updateSave(item.slug, bonus() - 1)}>−</button>
          <strong>{signed(bonus())}</strong>
          <button type="button" class="stepper-button" aria-label={`+ ${label()}`}
            disabled={bonus() >= 3 || savePoints(draft()) <= 0} onClick={() => updateSave(item.slug, bonus() + 1)}>+</button>
        </div>
      </div>
    );
  };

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

  const pointSummary = (attributes, saves) => `${i18n().attributePoints}: ${attributes} · ${i18n().savePoints}: ${saves}`;
  const pointsLeft = (draft) => {
    const notice = pointSummary(balance(draft), savePoints(draft));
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
        hint={pointSummary(props.character.attribute_points, props.character.save_points)}
        editorNotice={pointsLeft}
        editorTools={starting() ? methods : undefined}
        onStartEdit={editAttributes}
        saveEditor={saveEditor}
        buildPayload={(abilities) => ({
          abilities,
          save_bonuses: saveBonuses(),
          ...(rolls() ? { starting_rolls: rolls() } : {})
        })}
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
        primarySlug={primarySlug()}
        saveValues={props.character.attribute_saves}
        saveLabel={i18n().save}
        saveScenarioFor={(slug) => ({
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
      <section class="character-stat-section" lang={locale()}>
        <SectionHeading title={i18n().passive} variant="stat" />
        <CharacterKeyStats gridClass="dc20-stat-grid" items={passiveStats()} />
      </section>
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
