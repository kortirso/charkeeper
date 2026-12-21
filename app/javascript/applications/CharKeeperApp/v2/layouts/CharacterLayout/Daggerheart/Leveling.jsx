import { batch, createEffect, createMemo, createSignal, For, Show, untrack } from 'solid-js';

import { Button, Checkbox, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import config from '../../../data/daggerheart.json';
import { localize, performResponse } from '../../../helpers';
import { fetchHomebrewsRequest } from '../../CharactersLayout/api';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    available: 'Available advancements',
    cancel: 'Cancel',
    classSelect: 'Multiclass',
    confirmLevel: 'Confirm level {{level}}',
    currentLevel: 'Current level',
    domainCards: 'Gain an additional domain card',
    domainSelect: 'Domain from the new class',
    evasion: 'Gain +1 Evasion',
    experience: 'Increase two Experiences by +1',
    health: 'Gain an additional Hit Point slot',
    levelUp: 'Advance to level {{level}}',
    maxLevel: 'Maximum level reached',
    multiclass: 'Multiclass',
    multiclassHint: 'Multiclassing and subclass advancement are permanent choices. Multiclassing costs both advancements.',
    proficiency: 'Gain +1 Proficiency',
    save: 'Save advancements',
    saving: 'Saving…',
    saveBeforeLevel: 'Save the selected advancements before leveling up.',
    selectTraits: 'Traits improved in this tier',
    stress: 'Gain an additional Stress slot',
    subclass: 'Advance a subclass',
    subclassSelect: 'Subclass',
    subclassMasterySelect: 'Class whose subclass advances',
    tier: 'Tier {{tier}}',
    traits: 'Increase two character traits by +1',
    warning: 'Spend all advancements before entering the next tier.'
  },
  ru: {
    available: 'Доступно улучшений',
    cancel: 'Отмена',
    classSelect: 'Новый класс',
    confirmLevel: 'Подтвердить {{level}} уровень',
    currentLevel: 'Текущий уровень',
    domainCards: 'Получить дополнительную карту домена',
    domainSelect: 'Домен нового класса',
    evasion: 'Получить +1 к Уклонению',
    experience: 'Повысить два Опыта на +1',
    health: 'Получить дополнительную ячейку ран',
    levelUp: 'Повысить до {{level}} уровня',
    maxLevel: 'Достигнут максимальный уровень',
    multiclass: 'Взять мультикласс',
    multiclassHint: 'Мультикласс и развитие подкласса — необратимые решения. Мультикласс занимает оба улучшения.',
    proficiency: 'Получить +1 к Мастерству',
    save: 'Сохранить улучшения',
    saving: 'Сохраняем…',
    saveBeforeLevel: 'Сначала сохраните выбранные улучшения.',
    selectTraits: 'Характеристики, улучшенные на этом ранге',
    stress: 'Получить дополнительную ячейку стресса',
    subclass: 'Развить подкласс',
    subclassSelect: 'Подкласс',
    subclassMasterySelect: 'Класс для развития подкласса',
    tier: 'Ранг {{tier}}',
    traits: 'Повысить две характеристики на +1',
    warning: 'Перед переходом на следующий ранг распределите все улучшения.'
  },
  es: {
    available: 'Mejoras disponibles',
    cancel: 'Cancelar',
    classSelect: 'Nueva clase',
    confirmLevel: 'Confirmar nivel {{level}}',
    currentLevel: 'Nivel actual',
    domainCards: 'Obtener una carta de dominio adicional',
    domainSelect: 'Dominio de la nueva clase',
    evasion: 'Obtener +1 Evasión',
    experience: 'Aumentar dos Experiencias en +1',
    health: 'Obtener un espacio de Vida adicional',
    levelUp: 'Subir al nivel {{level}}',
    maxLevel: 'Nivel máximo alcanzado',
    multiclass: 'Multiclase',
    multiclassHint: 'La multiclase y el avance de subclase son permanentes. La multiclase cuesta ambas mejoras.',
    proficiency: 'Obtener +1 Competencia',
    save: 'Guardar mejoras',
    saving: 'Guardando…',
    saveBeforeLevel: 'Guarda las mejoras seleccionadas antes de subir de nivel.',
    selectTraits: 'Rasgos mejorados en este rango',
    stress: 'Obtener un espacio de Estrés adicional',
    subclass: 'Avanzar una subclase',
    subclassSelect: 'Subclase',
    subclassMasterySelect: 'Clase cuya subclase avanza',
    tier: 'Rango {{tier}}',
    traits: 'Aumentar dos rasgos en +1',
    warning: 'Gasta todas las mejoras antes de entrar al siguiente rango.'
  }
};

const replace = (value, variables) => Object.entries(variables).reduce(
  (result, [key, replacement]) => result.replace(`{{${key}}}`, replacement), value
);

export const DaggerheartLeveling = (props) => {
  const [leveling, setLeveling] = createSignal(untrack(() => structuredClone(props.character.leveling)));
  const [homebrews, setHomebrews] = createSignal();
  const [newClass, setNewClass] = createSignal(null);
  const [newSubclass, setNewSubclass] = createSignal(null);
  const [subclassClass, setSubclassClass] = createSignal(null);
  const [domains, setDomains] = createSignal(untrack(() => ({ ...props.character.domains })));
  const [saving, setSaving] = createSignal(false);
  const [armed, setArmed] = createSignal(false);
  const [warning, setWarning] = createSignal('');

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales.daggerheart;
    return providerLocale?.includes(`${locale()}-`) ? providerLocale : locale();
  });

  createEffect(() => {
    fetchHomebrewsRequest(appState.accessToken).then((result) => setHomebrews(result));
  });

  const tier = () => props.character.tier;
  const tierKey = () => String(tier());
  const levelPoints = () => (props.character.level - 1) * 2;
  const spentPoints = createMemo(() => Object.entries(leveling()).reduce((total, [slug, value]) => {
    if (slug === 'selected_traits') return total;
    if (slug === 'traits') return total + Object.values(value).reduce((sum, amount) => sum + amount, 0);
    return total + Number(value || 0) * (['proficiency', 'multiclass'].includes(slug) ? 2 : 1);
  }, 0));
  const availablePoints = () => levelPoints() - spentPoints();

  const basicOptions = createMemo(() => [
    { attribute: 'traits', label: i18n().traits, max: 3, value: leveling().traits[tierKey()] || 0 },
    { attribute: 'health', label: i18n().health, max: (tier() - 1) * 2, value: leveling().health },
    { attribute: 'stress', label: i18n().stress, max: (tier() - 1) * 2, value: leveling().stress },
    { attribute: 'experience', label: i18n().experience, max: tier() - 1, value: leveling().experience },
    { attribute: 'domain_cards', label: i18n().domainCards, max: tier() - 1, value: leveling().domain_cards },
    { attribute: 'evasion', label: i18n().evasion, max: tier() - 1, value: leveling().evasion }
  ]);

  const advancedOptions = createMemo(() => tier() < 3 ? [] : [
    { attribute: 'proficiency', label: i18n().proficiency, max: tier() - 2, value: leveling().proficiency, cost: 2 },
    { attribute: 'subclass', label: i18n().subclass, max: Math.max(0, tier() - 2 - leveling().multiclass), value: leveling().subclass },
    { attribute: 'multiclass', label: i18n().multiclass, max: Math.max(0, tier() - 2 - leveling().subclass), value: leveling().multiclass, cost: 2 }
  ]);

  const setOption = (option, value) => {
    const next = option.value === value ? value - 1 : value;
    const delta = (next - option.value) * (option.cost || 1);
    if (delta > availablePoints()) return;

    setArmed(false);
    setWarning('');
    if (option.attribute === 'traits') {
      const selected = leveling().selected_traits[tierKey()] || [];
      setLeveling((current) => ({
        ...current,
        traits: { ...current.traits, [tierKey()]: next },
        selected_traits: { ...current.selected_traits, [tierKey()]: selected.slice(0, next * 2) }
      }));
    } else {
      setLeveling((current) => ({ ...current, [option.attribute]: next }));
    }
  };

  const allClasses = createMemo(() => {
    const custom = homebrews()?.daggerheart || {};
    const defaults = Object.fromEntries(Object.entries(config.classes).map(([slug, values]) => [slug, {
      ...values,
      subclasses: { ...values.subclasses, ...(custom.subclasses?.[slug] || {}) }
    }]));
    const customClasses = Object.fromEntries(Object.entries(custom.classes || {}).map(([slug, values]) => [slug, {
      ...values,
      subclasses: custom.subclasses?.[slug] || {}
    }]));
    return { ...defaults, ...customClasses };
  });

  const mergedClasses = createMemo(() => {
    const classSlugs = new Set(Object.keys(props.character.classes || {}));
    return Object.fromEntries(Object.entries(allClasses()).filter(([slug]) => !classSlugs.has(slug)));
  });

  const classOptions = createMemo(() => Object.fromEntries(
    Object.entries(mergedClasses()).map(([slug, values]) => [slug, localize(values.name, currentLocale())])
  ));

  const subclassOptions = createMemo(() => Object.fromEntries(
    Object.entries(mergedClasses()[newClass()]?.subclasses || {}).map(([slug, values]) => [slug, localize(values.name, currentLocale())])
  ));

  const domainOptions = createMemo(() => Object.fromEntries(
    (mergedClasses()[newClass()]?.domains || []).map((slug) => [slug, localize(config.domains[slug]?.name, currentLocale())])
  ));

  const existingClassOptions = createMemo(() => Object.fromEntries(
    Object.keys(props.character.classes || {}).map((slug) => [slug, allClasses()[slug]?.name ? localize(allClasses()[slug].name, currentLocale()) : slug])
  ));

  const needsMulticlass = () => Object.keys(props.character.classes || {}).length <= leveling().multiclass;
  const subclassAdvances = () => Object.values(props.character.subclasses_mastery || {}).reduce(
    (total, value) => total + Math.max(0, value - 1), 0
  );
  const needsSubclass = () => subclassAdvances() < leveling().subclass;
  const traitSelectionComplete = () => (leveling().selected_traits[tierKey()] || []).length === (leveling().traits[tierKey()] || 0) * 2;
  const multiclassComplete = () => !needsMulticlass() || (newClass() && newSubclass() && domains()[newClass()]);
  const subclassComplete = () => !needsSubclass() || subclassClass();
  const canSave = () => traitSelectionComplete() && multiclassComplete() && subclassComplete();
  const hasUnsavedChanges = () => JSON.stringify(leveling()) !== JSON.stringify(props.character.leveling)
    || (needsMulticlass() && multiclassComplete())
    || (needsSubclass() && subclassComplete());

  const changeTraits = (values) => setLeveling((current) => ({
    ...current,
    selected_traits: { ...current.selected_traits, [tierKey()]: values }
  }));

  const changeClass = (value) => batch(() => {
    setNewClass(value);
    setNewSubclass(null);
    setDomains((current) => ({ ...current, [value]: null }));
  });

  const changeDomain = (value) => setDomains((current) => ({ ...current, [newClass()]: value }));

  const save = async () => {
    if (saving() || !canSave()) return;

    setSaving(true);
    let payload = { leveling: leveling() };

    if (needsMulticlass()) {
      payload = {
        ...payload,
        classes: { ...props.character.classes, [newClass()]: 1 },
        subclasses: { ...props.character.subclasses, [newClass()]: newSubclass() },
        subclasses_mastery: { ...props.character.subclasses_mastery, [newSubclass()]: 1 },
        domains: domains()
      };
    }
    if (needsSubclass()) {
      const subclass = props.character.subclasses[subclassClass()];
      payload = {
        ...payload,
        subclasses_mastery: {
          ...(payload.subclasses_mastery || props.character.subclasses_mastery),
          [subclass]: (props.character.subclasses_mastery[subclass] || 1) + 1
        }
      };
    }

    const result = await updateCharacterAttributesRequest(appState.accessToken, 'daggerheart', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          props.onReplaceCharacter(result.character);
          setLeveling(structuredClone(result.character.leveling));
          setSaving(false);
        });
      },
      function() {
        setSaving(false);
      }
    );
  };

  const levelUp = async () => {
    if (props.character.level >= 10 || saving()) return;

    if ([4, 7].includes(props.character.level) && availablePoints() > 0) {
      setWarning(i18n().warning);
      return;
    }
    if (!armed()) {
      setArmed(true);
      return;
    }

    setSaving(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken, 'daggerheart', props.character.id, { level: props.character.level + 1 }
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          props.onReplaceCharacter(result.character);
          setLeveling(structuredClone(result.character.leveling));
          setDomains({ ...result.character.domains });
          setNewClass(null);
          setNewSubclass(null);
          setSubclassClass(null);
          setArmed(false);
          setWarning('');
          setSaving(false);
        });
      },
      function() {
        setSaving(false);
      }
    );
  };

  const renderOption = (option) => (
    <article class="leveling-option">
      <div class="leveling-option-copy"><p>{option.label}</p><Show when={option.cost === 2}><span>×2</span></Show></div>
      <div class="leveling-slots">
        <For each={Array.from({ length: option.max }, (_, index) => index + 1)}>
          {(index) =>
            <Checkbox checked={option.value >= index} onChange={() => setOption(option, index)} />
          }
        </For>
      </div>
    </article>
  );

  return (
    <div class="leveling-form">
      <div class="leveling-summary">
        <div><span>{i18n().currentLevel}</span><strong>{props.character.level}</strong></div>
        <div><span>{replace(i18n().tier, { tier: tier() })}</span><strong>{availablePoints()}</strong><small>{i18n().available}</small></div>
      </div>
      <div class="leveling-options">
        <For each={basicOptions()}>{renderOption}</For>
        <For each={advancedOptions()}>{renderOption}</For>
      </div>
      <Show when={(leveling().traits[tierKey()] || 0) > 0}>
        <Select
          multiple
          maxSelected={(leveling().traits[tierKey()] || 0) * 2}
          label={i18n().selectTraits}
          options={Object.fromEntries(Object.entries(config.traits).map(([slug, values]) => [slug, localize(values.name, currentLocale())]))}
          value={leveling().selected_traits[tierKey()] || []}
          onChange={changeTraits}
        />
      </Show>
      <Show when={needsMulticlass()}>
        <div class="leveling-dependent-fields">
          <Select searchable label={i18n().classSelect} options={classOptions()} value={newClass()} onChange={changeClass} />
          <Show when={newClass()}>
            <Select label={i18n().subclassSelect} options={subclassOptions()} value={newSubclass()} onChange={setNewSubclass} />
            <Select label={i18n().domainSelect} options={domainOptions()} value={domains()[newClass()]} onChange={changeDomain} />
          </Show>
          <p class="leveling-hint">{i18n().multiclassHint}</p>
        </div>
      </Show>
      <Show when={needsSubclass()}>
        <div class="leveling-dependent-fields">
          <Select label={i18n().subclassMasterySelect} options={existingClassOptions()} value={subclassClass()} onChange={setSubclassClass} />
          <p class="leveling-hint">{i18n().multiclassHint}</p>
        </div>
      </Show>
      <Show when={warning()}><p class="leveling-warning">{warning()}</p></Show>
      <div class="leveling-actions">
        <Button variant="secondary" disabled={saving() || !canSave() || !hasUnsavedChanges()} onClick={save}>{saving() ? i18n().saving : i18n().save}</Button>
        <Button
          disabled={saving() || props.character.level >= 10 || hasUnsavedChanges() || needsMulticlass() || needsSubclass()}
          title={hasUnsavedChanges() || needsMulticlass() || needsSubclass() ? i18n().saveBeforeLevel : undefined}
          onClick={levelUp}
        >
          {props.character.level >= 10
            ? i18n().maxLevel
            : replace(armed() ? i18n().confirmLevel : i18n().levelUp, { level: props.character.level + 1 })}
        </Button>
      </div>
    </div>
  );
};
