import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Checkbox, Select } from '../../../components';
import config from '../../../data/dc20.json';
import { useAppLocale } from '../../../context';
import { localize, translate } from '../../../helpers';

const TRANSLATION = {
  en: {
    ancestry: 'Ancestry',
    ancestryPoints: 'Ancestry points',
    customAncestry: 'Custom ancestry',
    decrease: 'Decrease',
    empty: 'No ancestry traits available',
    increase: 'Increase',
    loading: 'Loading ancestry traits…',
    showDescription: 'Show trait descriptions',
    standardAncestry: 'Use a standard ancestry',
    rules: 'Choose up to two ancestries. Spend exactly 5 points, gaining up to 2 from negative traits.',
    legacy: 'Choose a Beastborn ancestry',
    common: 'General Beast Traits'
  },
  ru: {
    ancestry: 'Родословная',
    ancestryPoints: 'Очки родословной',
    customAncestry: 'Своя родословная',
    decrease: 'Уменьшить',
    empty: 'Расовые черты недоступны',
    increase: 'Увеличить',
    loading: 'Загрузка расовых черт…',
    showDescription: 'Показывать описания черт',
    standardAncestry: 'Использовать готовую родословную',
    rules: 'Выберите до двух родословных. Потратьте ровно 5 очков. Отрицательные черты дают суммарно до 2 очков.',
    legacy: 'Выберите ветвь зверорождённых',
    common: 'Общие звериные черты'
  },
  es: {
    ancestry: 'Ancestría',
    ancestryPoints: 'Puntos de ancestría',
    customAncestry: 'Ancestría personalizada',
    decrease: 'Disminuir',
    empty: 'No hay rasgos de ancestría disponibles',
    increase: 'Aumentar',
    loading: 'Cargando rasgos de ancestría…',
    showDescription: 'Mostrar descripciones de rasgos',
    standardAncestry: 'Usar una ancestría estándar',
    rules: 'Elige hasta dos ancestrías. Gasta exactamente 5 puntos y gana hasta 2 por rasgos negativos.',
    legacy: 'Elige una ancestría bestial',
    common: 'Rasgos bestiales comunes'
  }
};

export const ancestryCost = (selection, features) => Object.values(selection).flat().reduce(
  (total, slug) => total + (features.find((item) => item.slug === slug)?.price || 0), 0
);

const ancestryEntries = Object.entries(config.ancestries);
const belongsTo = (trait, ancestry) => trait.origin_value === ancestry || trait.info?.ancestries?.includes(ancestry);
const isCommon = (trait) => trait.info?.ancestries?.length === 5;

export const Dc20AncestryBuilder = (props) => {
  const [useStandard, setUseStandard] = createSignal(!props.editing); // eslint-disable-line solid/reactivity
  const [standardAncestry, setStandardAncestry] = createSignal(undefined);
  const [showDescription, setShowDescription] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const saved = () => Object.values(props.saved || {}).flat();
  const features = createMemo(() => (props.features || []).filter((trait) => !trait.info?.retired || saved().includes(trait.slug)));
  const selectedFeats = () => props.value?.ancestry_feats || {};

  const standardAncestries = createMemo(() => Object.fromEntries(
    ancestryEntries.filter(([, ancestry]) => ancestry.default !== false)
  ));

  const availableAncestries = createMemo(() => ancestryEntries.filter(
    ([slug, ancestry]) => ancestry.legacy ? selectedFeats()[slug] : features().some((trait) => belongsTo(trait, slug))
  ));

  const selected = createMemo(() => Object.values(selectedFeats()).flat());
  const selectedFeatures = createMemo(() => selected().map((slug) => features().find((item) => item.slug === slug)).filter(Boolean));
  const pointsLeft = createMemo(() => (props.pointBudget ?? 5) - ancestryCost(selectedFeats(), features()));
  const negativePoints = () => selectedFeatures().reduce((sum, item) => sum - Math.min(0, item.price), 0);
  const count = (slug) => selected().filter((value) => value === slug).length;
  const dependenciesMet = (info) => (!info?.requires || count(info.requires) > 0);
  const ancestryLimit = () => props.ancestryLimit ?? 2;
  const valid = () => Object.keys(selectedFeats()).length > 0 && Object.keys(selectedFeats()).length <= ancestryLimit()
    && negativePoints() <= 2 && (props.editing ? pointsLeft() >= 0 : pointsLeft() === 0)
    && selectedFeatures().every(({ slug, info }) => dependenciesMet(info) && (!info?.per_trait || count(slug) <= count(info.per_trait)));

  createEffect(() => props.onValidityChange?.(useStandard() ? Boolean(standardAncestry()) : valid()));

  const featuresFor = (ancestry) => features()
    .filter((trait) => belongsTo(trait, ancestry) && (ancestry !== 'beastborn' || count(trait.slug)))
    .sort((left, right) => left.price - right.price || left.title.localeCompare(right.title));

  const selectedCount = (feature, ancestry) => selectedFeats()[ancestry]?.filter((slug) => slug === feature.slug).length || 0;
  const selectedAncestryCount = (ancestry) => selectedFeats()[ancestry]?.length || 0;

  const canAdd = (feature, ancestry) => {
    if (ancestry === 'beastborn' || feature.info?.retired) return false;
    if (props.editing && feature.price < 0 && !saved().includes(feature.slug)) return false;
    if (!selectedFeats()[ancestry] && Object.keys(selectedFeats()).length >= ancestryLimit()) return false;
    if (!dependenciesMet(feature.info)) return false;
    if (feature.info?.per_trait && count(feature.slug) >= count(feature.info.per_trait)) return false;
    if (feature.info?.max && count(feature.slug) >= feature.info.max) return false;
    if (!feature.info?.multiple && selectedFeatures().some((item) => item.title === feature.title)) return false;
    if (feature.price === 0) return !selectedFeatures().some((item) => item.price === 0);
    if (feature.price < 0) return negativePoints() - feature.price <= 2;

    return pointsLeft() >= feature.price;
  };

  const branches = createMemo(() => Object.fromEntries(availableAncestries().filter(([slug, ancestry]) => (
    !ancestry.legacy && ancestry.default === false && (selectedFeats().beastborn || []).every((key) =>
      features().some((trait) => trait.slug === key && belongsTo(trait, slug))
    )
  ))));

  const chooseBranch = (ancestry) => {
    const { beastborn, ...others } = selectedFeats();
    props.onChange({ ancestry_feats: { ...others, [ancestry]: [...(others[ancestry] || []), ...beastborn] } });
  };

  const updateFeature = (feature, ancestry, amount) => {
    const current = [...(selectedFeats()[ancestry] || [])];

    if (amount > 0) {
      if (!canAdd(feature, ancestry)) return;

      current.push(feature.slug);
    } else {
      const index = current.indexOf(feature.slug);
      if (index < 0) return;

      current.splice(index, 1);
    }

    const ancestryFeats = { ...selectedFeats(), [ancestry]: current };
    if (current.length === 0) delete ancestryFeats[ancestry];
    props.onChange({ ancestry_feats: ancestryFeats, default_ancestry: undefined });
  };

  const toggleFeature = (feature, ancestry) => updateFeature(feature, ancestry, selectedCount(feature, ancestry) > 0 ? -1 : 1);

  const toggleStandard = (checked) => {
    setUseStandard(checked);
    props.onChange({
      ancestry_feats: checked ? {} : selectedFeats(),
      default_ancestry: checked ? standardAncestry() : undefined
    });
  };

  const selectStandardAncestry = (value) => {
    setStandardAncestry(value);
    props.onChange({ ancestry_feats: {}, default_ancestry: value });
  };

  const renderFeature = (feature, ancestry) => (
    <div class="dc20-ancestry-feature">
      <Show
        when={feature.info?.multiple}
        fallback={
          <Checkbox
            checked={selectedCount(feature, ancestry) > 0}
            disabled={selectedCount(feature, ancestry) === 0 && !canAdd(feature, ancestry)}
            label={`${feature.title} (${feature.price})`}
            onChange={() => toggleFeature(feature, ancestry)}
          />
        }
      >
        <div class="dc20-ancestry-stepper">
          <Button
            aria-label={`${i18n().decrease} ${feature.title}`}
            disabled={selectedCount(feature, ancestry) === 0}
            size="small"
            variant="secondary"
            onClick={() => updateFeature(feature, ancestry, -1)}
          >
            −
          </Button>
          <span>{selectedCount(feature, ancestry)}</span>
          <Button
            aria-label={`${i18n().increase} ${feature.title}`}
            disabled={!canAdd(feature, ancestry)}
            size="small"
            variant="secondary"
            onClick={() => updateFeature(feature, ancestry, 1)}
          >
            +
          </Button>
          <span>{feature.title} ({feature.price})</span>
        </div>
      </Show>
      <Show when={showDescription() && feature.description}>
        <div
          class="dc20-ancestry-feature-description"
          innerHTML={feature.description} // eslint-disable-line solid/no-innerhtml
        />
      </Show>
    </div>
  );

  return (
    <>
      <Show when={!props.editing}>
        <Checkbox checked={useStandard()} label={i18n().standardAncestry} onChange={toggleStandard} />
      </Show>
      <Show
        when={!useStandard()}
        fallback={
          <Select
            searchable
            label={i18n().ancestry}
            options={translate(standardAncestries(), locale(), true)}
            value={standardAncestry()}
            onSelect={selectStandardAncestry}
          />
        }
      >
        <div class="dc20-ancestry-builder-header">
          <Show when={!props.editing}><h3>{i18n().customAncestry}</h3></Show>
          <span>{i18n().ancestryPoints}: {pointsLeft()}</span>
        </div>
        <Show when={!props.editing}><p class="dc20-ancestry-builder-state">{i18n().rules}</p></Show>
        <Checkbox checked={showDescription()} label={i18n().showDescription} onChange={setShowDescription} />
        <Show
          when={props.features !== undefined}
          fallback={<p class="dc20-ancestry-builder-state">{i18n().loading}</p>}
        >
          <Show
            when={features().length > 0}
            fallback={<p class="dc20-ancestry-builder-state">{i18n().empty}</p>}
          >
            <div class="dc20-option-groups">
              <For each={availableAncestries()}>
                {([ancestry, values]) =>
                  <details class="dc20-option-group">
                    <summary>
                      <span>{localize(values.name, locale())}</span>
                      <Show when={selectedAncestryCount(ancestry) > 0}>
                        <span class="dc20-option-group-count">{selectedAncestryCount(ancestry)}</span>
                      </Show>
                    </summary>
                    <div class="dc20-option-group-content">
                      <Show when={values.legacy}>
                        <Select label={i18n().legacy} options={translate(branches(), locale(), true)} onSelect={chooseBranch} />
                      </Show>
                      <For each={featuresFor(ancestry).filter((item) => !isCommon(item))}>
                        {(feature) => renderFeature(feature, ancestry)}
                      </For>
                      <Show when={featuresFor(ancestry).some(isCommon)}>
                        <section class="dc20-ancestry-subgroup">
                          <h4>{i18n().common}</h4>
                          <For each={featuresFor(ancestry).filter(isCommon)}>
                            {(feature) => renderFeature(feature, ancestry)}
                          </For>
                        </section>
                      </Show>
                    </div>
                  </details>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </>
  );
};
