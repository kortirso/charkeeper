import { createMemo, createSignal, For, Show } from 'solid-js';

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
    groups: {
      'Senses': 'Senses',
      'Mobility': 'Mobility',
      'Jumping': 'Jumping',
      'Flying': 'Flying',
      'Body': 'Body',
      'Natural Weapon': 'Natural Weapon',
      'Miscellaneous': 'Miscellaneous'
    }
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
    groups: {
      'Senses': 'Чувства',
      'Mobility': 'Подвижность',
      'Jumping': 'Прыгучесть',
      'Flying': 'Полёт',
      'Body': 'Тело',
      'Natural Weapon': 'Оружие',
      'Miscellaneous': 'Разное'
    }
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
    groups: {
      'Senses': 'Sentidos',
      'Mobility': 'Movilidad',
      'Jumping': 'Salto',
      'Flying': 'Vuelo',
      'Body': 'Cuerpo',
      'Natural Weapon': 'Arma natural',
      'Miscellaneous': 'Varios'
    }
  }
};

export const Dc20AncestryBuilder = (props) => {
  const [useStandard, setUseStandard] = createSignal(!props.editing); // eslint-disable-line solid/reactivity
  const [standardAncestry, setStandardAncestry] = createSignal(undefined);
  const [showDescription, setShowDescription] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const features = () => props.features || [];
  const selectedFeats = () => props.value?.ancestry_feats || {};

  const standardAncestries = createMemo(() => Object.fromEntries(
    Object.entries(config.ancestries).filter(([, ancestry]) => ancestry.default !== false)
  ));

  const availableAncestries = createMemo(() => Object.entries(config.ancestries).filter(
    ([slug]) => features().some((feature) => feature.origin_value === slug)
  ));

  const selectedFeatures = createMemo(() => Object.entries(selectedFeats()).flatMap(([ancestry, slugs]) => (
    slugs.map((slug) => features().find((feature) => feature.origin_value === ancestry && feature.slug === slug))
  )).filter(Boolean));

  const pointsLeft = createMemo(() => (props.pointBudget ?? 5) - selectedFeatures().reduce((sum, feature) => sum + feature.price, 0));
  const minorTraits = createMemo(() => selectedFeatures().filter((feature) => feature.price === 0).length);
  const negativeTraits = createMemo(() => selectedFeatures().filter((feature) => feature.price < 0).length);

  const featuresFor = (ancestry, group) => features()
    .filter((feature) => feature.origin_value === ancestry && (!group || feature.info?.group === group))
    .sort((left, right) => left.price - right.price || left.title.localeCompare(right.title));

  const selectedCount = (feature) => selectedFeats()[feature.origin_value]?.filter((slug) => slug === feature.slug).length || 0;
  const selectedAncestryCount = (ancestry) => selectedFeats()[ancestry]?.length || 0;

  const canAdd = (feature) => {
    if (feature.price === 0) return minorTraits() < 1;
    if (feature.price < 0) return negativeTraits() < 2;

    return true;
  };

  const updateFeature = (feature, amount) => {
    const ancestry = feature.origin_value;
    const current = [...(selectedFeats()[ancestry] || [])];

    if (amount > 0) {
      if (!canAdd(feature)) return;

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

  const toggleFeature = (feature) => updateFeature(feature, selectedCount(feature) > 0 ? -1 : 1);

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

  const renderFeature = (feature) => (
    <div class="dc20-ancestry-feature">
      <Show
        when={feature.info?.multiple}
        fallback={
          <Checkbox
            checked={selectedCount(feature) > 0}
            disabled={selectedCount(feature) === 0 && !canAdd(feature)}
            label={`${feature.title} (${feature.price})`}
            onChange={() => toggleFeature(feature)}
          />
        }
      >
        <div class="dc20-ancestry-stepper">
          <Button
            aria-label={`${i18n().decrease} ${feature.title}`}
            disabled={selectedCount(feature) === 0}
            size="small"
            variant="secondary"
            onClick={() => updateFeature(feature, -1)}
          >
            −
          </Button>
          <span>{selectedCount(feature)}</span>
          <Button
            aria-label={`${i18n().increase} ${feature.title}`}
            disabled={!canAdd(feature)}
            size="small"
            variant="secondary"
            onClick={() => updateFeature(feature, 1)}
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
                      <Show
                        when={values.default === false}
                        fallback={<For each={featuresFor(ancestry)}>{renderFeature}</For>}
                      >
                        <For each={Object.entries(i18n().groups)}>
                          {([group, label]) =>
                            <Show when={featuresFor(ancestry, group).length > 0}>
                              <section class="dc20-ancestry-subgroup">
                                <h4>{label}</h4>
                                <For each={featuresFor(ancestry, group)}>{renderFeature}</For>
                              </section>
                            </Show>
                          }
                        </For>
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
