import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Checkbox, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { fetchBeastformsRequest, updateDaggerheartFormRequest } from './api';

const TRANSLATION = {
  en: {
    advantages: 'Advantages',
    baseBeast: 'Base beastform',
    beastform: 'Beastform',
    cancel: 'Cancel',
    description: 'While in Beastform, you cannot use weapons or cast spells from Domain Cards. You can still use class features, abilities, and Beastform-specific actions.',
    examples: 'Examples',
    hybridBeasts: 'Base beastforms for the hybrid',
    hybridSettings: 'Hybrid traits',
    legendaryHybrid: 'Mark an additional Stress and choose two Beastform options from Tiers 1–2.',
    legendaryHybridHelp: 'Choose a total of four advantages and two features from those options.',
    mythicHybrid: 'Mark 2 additional Stress and choose three Beastform options from Tiers 1–3.',
    mythicHybridHelp: 'Choose a total of five advantages and three features from those options.',
    naturalForm: 'Natural form',
    save: 'Save'
  },
  ru: {
    advantages: 'Преимущества',
    baseBeast: 'Базовая звериная форма',
    beastform: 'Звериная форма',
    cancel: 'Отмена',
    description: 'В звериной форме нельзя использовать оружие или заклинания с карт домена. При этом остаются доступны классовые черты, способности и действия выбранной формы.',
    examples: 'Примеры',
    hybridBeasts: 'Базовые формы для гибрида',
    hybridSettings: 'Свойства гибрида',
    legendaryHybrid: 'Отметьте дополнительный Стресс и выберите две звериные формы 1–2 ранга.',
    legendaryHybridHelp: 'Выберите суммарно четыре преимущества и две способности этих форм.',
    mythicHybrid: 'Отметьте 2 дополнительных Стресса и выберите три звериные формы 1–3 ранга.',
    mythicHybridHelp: 'Выберите суммарно пять преимуществ и три способности этих форм.',
    naturalForm: 'Естественная форма',
    save: 'Сохранить'
  },
  es: {
    advantages: 'Ventajas',
    baseBeast: 'Forma bestial base',
    beastform: 'Forma bestial',
    cancel: 'Cancelar',
    description: 'En Forma Bestial no puedes usar armas ni lanzar hechizos de cartas de Dominio. Aún puedes usar rasgos de clase, habilidades y acciones específicas de la forma.',
    examples: 'Ejemplos',
    hybridBeasts: 'Formas bestiales base para el híbrido',
    hybridSettings: 'Rasgos del híbrido',
    legendaryHybrid: 'Marca un Estrés adicional y elige dos formas bestiales de los rangos 1–2.',
    legendaryHybridHelp: 'Elige un total de cuatro ventajas y dos rasgos de esas formas.',
    mythicHybrid: 'Marca 2 Estrés adicionales y elige tres formas bestiales de los rangos 1–3.',
    mythicHybridHelp: 'Elige un total de cinco ventajas y tres rasgos de esas formas.',
    naturalForm: 'Forma natural',
    save: 'Guardar'
  }
};

const hybridKinds = ['legendary_hybrid', 'mythic_hybrid'];

export const DaggerheartBeastform = (props) => {
  const [beastforms, setBeastforms] = createSignal(undefined);
  const [advantages, setAdvantages] = createSignal({});
  const [hybridDraft, setHybridDraft] = createSignal({});
  const [saving, setSaving] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const activeBeastform = () => props.character.beastform;
  const activeHybrid = () => props.character.hybrid || {};
  const isHybrid = () => hybridKinds.includes(activeBeastform());

  createEffect(() => {
    if (beastforms()) return;

    fetchBeastformsRequest(appState.accessToken).then((result) => {
      if (!result.beastforms) return;

      batch(() => {
        setBeastforms(result.beastforms);
        setAdvantages(result.advantages || {});
      });
    });
  });

  createEffect(() => {
    props.character.id;
    setHybridDraft(structuredClone(activeHybrid()));
  });

  const beastformOptions = createMemo(() => Object.fromEntries([
    ['none', i18n().naturalForm],
    ...Object.entries(beastforms() || {})
      .filter(([, values]) => values.tier <= props.character.tier)
      .map(([slug, values]) => [slug, `${localize(values.name, locale())} · T${values.tier}`])
  ]));

  const baseTier = () => {
    if (activeBeastform() === 'legendary_beast') return 1;
    if (['mythic_beast', 'legendary_hybrid'].includes(activeBeastform())) return 2;
    if (activeBeastform() === 'mythic_hybrid') return 3;

    return 0;
  };

  const baseBeastOptions = createMemo(() => Object.fromEntries(
    Object.entries(beastforms() || {})
      .filter(([, values]) => values.tier <= baseTier() && values.advantages)
      .map(([slug, values]) => [slug, `${localize(values.name, locale())} · T${values.tier}`])
  ));

  const currentBaseBeast = createMemo(() => {
    const config = beastforms() || {};
    return config[props.character.beast] || config[activeBeastform()];
  });

  const updateForm = async (payload, onSuccess) => {
    if (saving()) return;

    setSaving(true);
    const result = await updateDaggerheartFormRequest(
      appState.accessToken,
      props.character.id,
      payload
    );

    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        onSuccess?.();
        await props.onReloadCharacter();
        setSaving(false);
      },
      function() {
        setSaving(false);
      }
    );
  };

  const changeBeastform = (value) => updateForm({
    beastform: value === 'none' ? null : value,
    beast: null,
    hybrid: {}
  });

  const changeBaseBeast = (value) => updateForm({ beast: value, hybrid: {} });

  const changeHybridBeasts = (values) => {
    const current = activeHybrid();
    const hybrid = Object.fromEntries(values.map((slug) => [slug, current[slug] || { adv: [], features: [] }]));
    updateForm({ hybrid });
  };

  const toggleHybridValue = (beastSlug, field, value) => {
    const current = hybridDraft()[beastSlug] || { adv: [], features: [] };
    const values = current[field].includes(value)
      ? current[field].filter((item) => item !== value)
      : [...current[field], value];

    setHybridDraft({
      ...hybridDraft(),
      [beastSlug]: { ...current, [field]: values }
    });
  };

  const resetHybridDraft = () => setHybridDraft(structuredClone(activeHybrid()));
  const saveHybridDraft = () => updateForm({ hybrid: hybridDraft() });

  const advantageNames = (values) => values
    .map((slug) => localize(advantages()[slug], locale()))
    .join(', ');

  return (
    <Show when={beastforms()} fallback={<div class="loading">…</div>}>
      <section class="daggerheart-form-section">
        <div class="character-stat-heading">
          <h2>{i18n().beastform}</h2>
        </div>
        <Select
          disabled={saving()}
          options={beastformOptions()}
          value={activeBeastform() || 'none'}
          searchable
          onChange={changeBeastform}
        />
        <Show when={['legendary_beast', 'mythic_beast'].includes(activeBeastform())}>
          <Select
            disabled={saving()}
            label={i18n().baseBeast}
            options={baseBeastOptions()}
            value={props.character.beast}
            onChange={changeBaseBeast}
          />
        </Show>
        <Show when={isHybrid()}>
          <p class="daggerheart-form-hint">
            {activeBeastform() === 'legendary_hybrid' ? i18n().legendaryHybrid : i18n().mythicHybrid}
          </p>
          <Select
            disabled={saving()}
            label={i18n().hybridBeasts}
            options={baseBeastOptions()}
            value={Object.keys(activeHybrid())}
            multiple
            maxSelected={activeBeastform() === 'legendary_hybrid' ? 2 : 3}
            searchable
            onChange={changeHybridBeasts}
          />
          <Show when={Object.keys(hybridDraft()).length > 0}>
            <div class="inset-panel daggerheart-hybrid-settings">
              <div>
                <h3>{i18n().hybridSettings}</h3>
                <p class="daggerheart-form-hint">
                  {activeBeastform() === 'legendary_hybrid' ? i18n().legendaryHybridHelp : i18n().mythicHybridHelp}
                </p>
              </div>
              <div class="daggerheart-hybrid-grid">
                <For each={Object.entries(hybridDraft())}>
                  {([slug, values]) =>
                    <div class="daggerheart-hybrid-beast">
                      <strong>{localize(beastforms()[slug]?.name, locale())}</strong>
                      <For each={beastforms()[slug]?.advantages || []}>
                        {(advantage) =>
                          <Checkbox
                            checked={values.adv.includes(advantage)}
                            disabled={saving()}
                            label={localize(advantages()[advantage], locale())}
                            onChange={() => toggleHybridValue(slug, 'adv', advantage)}
                          />
                        }
                      </For>
                      <For each={Object.entries(beastforms()[slug]?.features || {})}>
                        {([feature, name]) =>
                          <Checkbox
                            checked={values.features.includes(feature)}
                            disabled={saving()}
                            label={localize(name, locale())}
                            onChange={() => toggleHybridValue(slug, 'features', feature)}
                          />
                        }
                      </For>
                    </div>
                  }
                </For>
              </div>
              <div class="form-actions">
                <Button size="small" variant="ghost" disabled={saving()} onClick={resetHybridDraft}>{i18n().cancel}</Button>
                <Button size="small" disabled={saving()} onClick={saveHybridDraft}>{i18n().save}</Button>
              </div>
            </div>
          </Show>
        </Show>
        <Show when={activeBeastform()}>
          <p class="daggerheart-form-hint">{i18n().description}</p>
          <Show when={currentBaseBeast()?.examples}>
            <p class="daggerheart-form-summary"><strong>{i18n().examples}:</strong> {localize(currentBaseBeast().examples, locale())}</p>
          </Show>
          <Show when={currentBaseBeast()?.advantages?.length > 0}>
            <p class="daggerheart-form-summary"><strong>{i18n().advantages}:</strong> {advantageNames(currentBaseBeast().advantages)}</p>
          </Show>
        </Show>
      </section>
    </Show>
  );
};
