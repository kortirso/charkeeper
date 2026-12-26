import { createMemo, createSignal } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, Conditions, Dc20Skills, SectionHeading } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize, signed } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    passive: 'Passive scores',
    abilities: 'Attributes',
    attributePoints: 'Attribute points left',
    combatMastery: 'Combat mastery',
    tier: 'Tier',
    size: 'Size',
    breath: 'Breath',
    save: 'Save',
    saveBonus: 'Save bonus',
    savePoints: 'Save points left',
    recommended: 'Recommended'
  },
  ru: {
    passive: 'Пассивные показатели',
    abilities: 'Характеристики',
    attributePoints: 'Осталось очков характеристик',
    combatMastery: 'Боевое мастерство',
    tier: 'Ранг',
    size: 'Размер',
    breath: 'Задержка дыхания',
    save: 'Спас',
    saveBonus: 'Бонус спаса',
    savePoints: 'Осталось очков спасов',
    recommended: 'Рекомендации'
  },
  es: {
    passive: 'Valores pasivos',
    abilities: 'Características',
    attributePoints: 'Puntos de atributo restantes',
    combatMastery: 'Maestría de combate',
    tier: 'Grado',
    size: 'Tamaño',
    breath: 'Aliento',
    save: 'Salvación',
    saveBonus: 'Bono de salvación',
    savePoints: 'Puntos de salvación disponibles',
    recommended: 'Recomendaciones'
  }
};

export const Dc20General = (props) => {
  const [saveBonuses, setSaveBonuses] = createSignal({});

  const [locale] = useAppLocale();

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
  const balance = (draft) => props.character.attribute_points + assigned(props.character.abilities) - assigned(draft);
  const savePoints = (draft) => draft.cha + 2 - assigned(saveBonuses());

  const updateSave = (slug, amount) => setSaveBonuses((current) => ({ ...current, [slug]: amount }));

  const saveEditor = (item) => {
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
            onClick={() => updateSave(item.slug, bonus() + 1)}>+</button>
        </div>
      </div>
    );
  };

  const pointSummary = (attributes, saves) => `${i18n().attributePoints}: ${attributes} · ${i18n().savePoints}: ${saves}`;
  const pointsLeft = (draft) => (
    <>
      <div>{pointSummary(balance(draft), savePoints(draft))}</div>
      <div>
        {i18n().recommended} · <span class="whitespace-nowrap">{i18n().abilities}: −2…{signed(props.character.attribute_limit)}</span>
        {' · '}<span class="whitespace-nowrap">{i18n().saveBonus}: 0…+3</span>
      </div>
    </>
  );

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
        onStartEdit={() => setSaveBonuses({ ...props.character.save_bonuses })}
        saveEditor={saveEditor}
        buildPayload={(abilities) => ({ abilities, save_bonuses: saveBonuses() })}
        canDecrease={(value) => value > -2}
        canIncrease={(value) => value < 8}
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
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <Dc20Skills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
