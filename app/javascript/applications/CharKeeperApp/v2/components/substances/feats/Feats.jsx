import { batch, createEffect, createMemo, createSignal, For, Match, Show, Switch } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Campfire, ChevronDown, CombatRest, LongCampfire, Moon, Picnic } from '../../../assets';
import { Button, Checkbox, Input, Select, TextArea } from '../../../components';
import { Dc20Enhancements, Dc20Range } from './Dc20FeatDetails';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize, readFromCache, writeToCache } from '../../../helpers';
import { createCharacterRollRequest } from '../rolls/api';
import { RollDie } from '../rolls/RollDie';
import {
  changeFeatRequest, createFeatRequest, removeFeatRequest, updateFeatResourcesRequest, updateFeatStateRequest
} from './api';

const FILTERS_CACHE_NAME = 'FeatsFiltersStatusV2';

const TRANSLATION = {
  en: {
    active: 'Active',
    add: 'Add feat',
    all: 'All feats',
    cancel: 'Cancel',
    collapse: 'Collapse feat',
    delete: 'Delete',
    description: 'Description',
    edit: 'Edit',
    empty: 'No feats here.',
    expand: 'Expand feat',
    expandAll: 'Expand all',
    grouped: 'By source',
    hidden: 'hidden',
    markdownHelp: 'Markdown is supported in the description.',
    other: 'Other',
    passive: 'Show passive feats',
    removeDie: 'Remove this die',
    rerollDie: 'Reroll this die',
    reserve: 'Reserve',
    rollDie: 'Roll this die',
    save: 'Save',
    settings: 'Display',
    source: 'Source',
    spend: 'Spend resource',
    title: 'Title',
    tokens: 'Tokens',
    price: {
      a: 'A',
      ap: 'AP',
      armor: 'Armor',
      health: 'Wounds',
      hope: 'Hope',
      mp: 'MP',
      r: 'R',
      sp: 'SP',
      stress: 'Stress'
    },
    refresh: {
      turn: 'End of turn',
      combat: 'Between combats',
      combat_rest: 'After combat',
      field_rest: 'Field rest',
      long_field_rest: 'Long field rest',
      long_rest: 'Long rest',
      one_at_short_rest: 'Short: 1, long: all',
      safe_rest: 'Safe rest',
      session: 'Between sessions',
      short_rest: 'Short rest'
    },
    groups: {
      ancestry: 'Ancestry',
      epicBoons: 'Epic Boons',
      archetype: 'Archetype',
      beastform: 'Beastform',
      class: 'Class',
      companion: 'Companion',
      community: 'Community',
      domainCards: 'Domain cards',
      equipment: 'Equipment',
      feat: 'Feats',
      general: 'General',
      legacy: 'Legacy',
      maneuver: 'Maneuvers',
      mechanic: 'Mechanics',
      other: 'Other',
      path: 'Path',
      perks: 'Perks',
      personal: 'Custom',
      race: 'Race',
      radiantPath: 'Radiant path',
      skill: 'Skill',
      species: 'Species',
      subclass: 'Subclass',
      subrace: 'Subrace',
      surge: 'Surges',
      transformation: 'Transformation',
      wildForm: 'Wild form'
    }
  },
  ru: {
    active: 'Активна',
    add: 'Добавить черту',
    all: 'Все черты',
    cancel: 'Отмена',
    collapse: 'Свернуть черту',
    delete: 'Удалить',
    description: 'Описание',
    edit: 'Изменить',
    empty: 'Здесь нет черт.',
    expand: 'Раскрыть черту',
    expandAll: 'Раскрыть все',
    grouped: 'По источнику',
    hidden: 'скрыто',
    markdownHelp: 'В описании можно использовать Markdown.',
    other: 'Другое',
    passive: 'Показать пассивные черты',
    removeDie: 'Убрать этот куб',
    rerollDie: 'Перебросить этот куб',
    reserve: 'Резерв',
    rollDie: 'Бросить этот куб',
    save: 'Сохранить',
    settings: 'Отображение',
    source: 'Источник',
    spend: 'Потратить ресурс',
    title: 'Название',
    tokens: 'Жетоны',
    price: {
      a: 'Д',
      ap: 'ОД',
      armor: 'Броня',
      health: 'Раны',
      hope: 'Надежда',
      mp: 'ОМ',
      r: 'Р',
      sp: 'ОВ',
      stress: 'Стресс'
    },
    refresh: {
      turn: 'Конец хода',
      combat: 'Между боями',
      combat_rest: 'После сражения',
      field_rest: 'Полевой отдых',
      long_field_rest: 'Длинный полевой отдых',
      long_rest: 'Длинный отдых',
      one_at_short_rest: 'Короткий: 1, длинный: все',
      safe_rest: 'Безопасный отдых',
      session: 'Между сессиями',
      short_rest: 'Короткий отдых'
    },
    groups: {
      ancestry: 'Происхождение',
      epicBoons: 'Эпические дары',
      archetype: 'Архетип',
      beastform: 'Звероформа',
      class: 'Класс',
      companion: 'Спутник',
      community: 'Сообщество',
      domainCards: 'Карты доменов',
      equipment: 'Экипировка',
      feat: 'Черты',
      general: 'Общие',
      legacy: 'Наследие',
      maneuver: 'Приёмы',
      mechanic: 'Механики',
      other: 'Другое',
      path: 'Путь',
      perks: 'Перки',
      personal: 'Свои',
      race: 'Раса',
      radiantPath: 'Путь Лучезарного',
      skill: 'Навыки',
      species: 'Вид',
      subclass: 'Подкласс',
      subrace: 'Подраса',
      surge: 'Всплески',
      transformation: 'Трансформация',
      wildForm: 'Дикая форма'
    }
  },
  es: {
    active: 'Activa',
    add: 'Añadir dote',
    all: 'Todas las dotes',
    cancel: 'Cancelar',
    collapse: 'Contraer dote',
    delete: 'Eliminar',
    description: 'Descripción',
    edit: 'Editar',
    empty: 'No hay dotes aquí.',
    expand: 'Expandir dote',
    expandAll: 'Expandir todo',
    grouped: 'Por origen',
    hidden: 'ocultas',
    markdownHelp: 'La descripción admite Markdown.',
    other: 'Otro',
    passive: 'Mostrar dotes pasivas',
    removeDie: 'Quitar este dado',
    rerollDie: 'Volver a tirar este dado',
    reserve: 'Reserva',
    rollDie: 'Tirar este dado',
    save: 'Guardar',
    settings: 'Visualización',
    source: 'Origen',
    spend: 'Gastar recurso',
    title: 'Título',
    tokens: 'Fichas',
    price: {
      a: 'A',
      ap: 'PA',
      armor: 'Armadura',
      health: 'Heridas',
      hope: 'Esperanza',
      mp: 'PM',
      r: 'R',
      sp: 'PE',
      stress: 'Estrés'
    },
    refresh: {
      turn: 'Fin del turno',
      combat: 'Entre combates',
      combat_rest: 'Después del combate',
      field_rest: 'Descanso de campo',
      long_field_rest: 'Descanso largo de campo',
      long_rest: 'Descanso largo',
      one_at_short_rest: 'Corto: 1, largo: todo',
      safe_rest: 'Descanso seguro',
      session: 'Entre sesiones',
      short_rest: 'Descanso corto'
    },
    groups: {
      ancestry: 'Linaje',
      epicBoons: 'Dones épicos',
      archetype: 'Arquetipo',
      beastform: 'Forma bestial',
      class: 'Clase',
      companion: 'Compañero',
      community: 'Comunidad',
      domainCards: 'Cartas de dominio',
      equipment: 'Equipo',
      feat: 'Dotes',
      general: 'Generales',
      legacy: 'Legado',
      maneuver: 'Maniobras',
      mechanic: 'Mecánicas',
      other: 'Otro',
      path: 'Senda',
      perks: 'Ventajas',
      personal: 'Propias',
      race: 'Raza',
      radiantPath: 'Senda radiante',
      skill: 'Habilidades',
      species: 'Especie',
      subclass: 'Subclase',
      subrace: 'Subraza',
      surge: 'Oleadas',
      transformation: 'Transformación',
      wildForm: 'Forma salvaje'
    }
  }
};

const PRICE_WITHOUT_VALUE = ['r'];
const REFRESH_ICONS = {
  combat: CombatRest,
  combat_rest: CombatRest,
  field_rest: Campfire,
  long_field_rest: LongCampfire,
  long_rest: LongCampfire,
  one_at_short_rest: Picnic,
  safe_rest: Moon,
  session: Moon,
  short_rest: Campfire
};

const GROUPS = {
  dnd5: [
    ['personal', ['character']],
    ['race', ['race']],
    ['subrace', ['subrace']],
    ['class', ['class']],
    ['subclass', ['subclass']]
  ],
  dnd2024: [
    ['personal', ['character']],
    ['species', ['species']],
    ['legacy', ['legacy']],
    ['class', ['class']],
    ['subclass', ['subclass']],
    ['feat', ['feat']]
  ],
  pathfinder2: [
    ['personal', ['character']],
    ['ancestry', ['ancestry', 'static_race', 'static_subrace', 'static_background']],
    ['class', ['class', 'static_class', 'static_subclass']],
    ['general', ['general']], ['skill', ['skill']],
    ['archetype', ['archetype']],
    ['companion', ['pet', 'familiar']]
  ],
  daggerheart: [
    ['personal', ['character']],
    ['ancestry', ['ancestry']],
    ['community', ['community']],
    ['class', ['class']],
    ['subclass', ['subclass']],
    ['domainCards', ['domain_card', 'parent']],
    ['equipment', ['equipment']],
    ['mechanic', ['mechanic']],
    ['beastform', ['beastform']],
    ['transformation', ['transformation']],
    ['companion', ['companion']]
  ],
  dc20: [
    ['personal', ['character']],
    ['ancestry', ['ancestry', 'base_ancestry']],
    ['class', ['class', 'class_additional', 'class_flavor']],
    ['subclass', ['subclass', 'subclass_flavor']],
    ['epicBoons', ['epic_boon']],
    ['maneuver', ['maneuver']],
    ['wildForm', ['wild_form']],
    ['general', ['talent']]
  ],
  nimble: [
    ['personal', ['character']],
    ['ancestry', ['ancestry']],
    ['class', ['class']],
    ['subclass', ['subclass']]
  ],
  cosmere: [
    ['personal', ['character']],
    ['ancestry', ['ancestry']],
    ['path', ['path', 'specialization']],
    ['radiantPath', ['radiant_path']],
    ['surge', ['surge']]
  ],
  fallout: [
    ['perks', ['general']]
  ],
  cthulhu7: [
    ['personal', ['character']]
  ],
  fate: [
    ['personal', ['character']]
  ]
};

const defaultSettings = { expandAll: false, showPassive: false, view: 'grouped' };

export const Feats = (props) => {
  const [activeGroupId, setActiveGroupId] = createSignal();
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [settings, setSettings] = createSignal(defaultSettings);
  const [settingsReady, setSettingsReady] = createSignal(false);
  const [editingId, setEditingId] = createSignal();
  const [formOpen, setFormOpen] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const [featValues, setFeatValues] = createSignal({});
  const [form, setForm] = createStore({ title: '', description: '' });

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const feats = () => character()?.features || [];
  const activationBlocked = (feat) => {
    if (feat.active || !feat.activation_limit) return false;

    return feats().filter((item) => item.active && item.info?.activation_group === feat.info.activation_group).length >= feat.activation_limit;
  };
  const featOrigin = (feat) => feat.wild_form ? 'wild_form' : feat.origin;
  const knownOrigins = () => (GROUPS[character()?.provider] || []).flatMap(([, origins]) => origins);
  const modifierMapping = createMemo(() => props.mapping ? localize(props.mapping, locale()) : {});

  createEffect(() => {
    setFeatValues(Object.fromEntries(feats().map((feat) => [feat.id, feat.value])));
  });

  createEffect(() => {
    if (settingsReady()) return;

    readFromCache(FILTERS_CACHE_NAME).then((value) => {
      try {
        if (value) setSettings({ ...defaultSettings, ...JSON.parse(value) });
      } catch { writeToCache(FILTERS_CACHE_NAME, null); }
      setSettingsReady(true);
    });
  });

  const saveSettings = (payload) => {
    const next = { ...settings(), ...payload };
    setSettings(next);
    writeToCache(FILTERS_CACHE_NAME, JSON.stringify(next));
  };

  const groups = createMemo(() => {
    const definitions = GROUPS[character()?.provider] || [];
    const providerOrigins = definitions.flatMap(([, origins]) => origins);
    const result = definitions
      .filter(([id, origins]) => id === 'personal' || feats().some((feat) => origins.includes(featOrigin(feat))))
      .map(([id, origins]) => ({ id, origins, title: i18n().groups[id] }));
    if (feats().some((feat) => !providerOrigins.includes(featOrigin(feat)))) {
      result.push({ id: 'other', origins: [], title: i18n().groups.other });
    }
    return result;
  });

  createEffect(() => {
    if (!groups().some((group) => group.id === activeGroupId())) setActiveGroupId(groups()[0]?.id);
  });

  const featBelongsToGroup = (feat, group) => group.id === 'other'
    ? !knownOrigins().includes(featOrigin(feat))
    : group.origins.includes(featOrigin(feat));

  const featsInGroup = (group) => feats().filter((feat) => featBelongsToGroup(feat, group));
  const hiddenFeatsInGroup = (group) => settings().showPassive
    ? []
    : featsInGroup(group).filter((feat) => feat.kind === 'update_result');
  const visibleFeatsInGroup = (group) => featsInGroup(group).filter(
    (feat) => settings().showPassive || feat.kind !== 'update_result'
  );

  const filteredFeats = createMemo(() => {
    return feats().filter((feat) => {
      if (!settings().showPassive && feat.kind === 'update_result') return false;
      if (settings().view !== 'grouped') return true;
      const activeGroup = groups().find((group) => group.id === activeGroupId());
      if (!activeGroup) return false;
      return featBelongsToGroup(feat, activeGroup);
    });
  });

  const sourceTitle = (feat) => groups().find((group) => group.origins.includes(featOrigin(feat)))?.title || i18n().other;
  const isExpanded = (feat) => settings().expandAll || expandedIds().includes(feat.id);
  const toggleExpanded = (feat) => setExpandedIds((current) => current.includes(feat.id)
    ? current.filter((id) => id !== feat.id)
    : [...current, feat.id]);

  const closeForm = () => batch(() => {
    setEditingId();
    setForm({ title: '', description: '' });
    setFormOpen(false);
  });

  const addFeat = () => batch(() => {
    setActiveGroupId('personal');
    setEditingId();
    setForm({ title: '', description: '' });
    setFormOpen(true);
  });

  const editFeat = (event, feat) => {
    event.stopPropagation();
    batch(() => {
      setEditingId(feat.id);
      setForm({ title: feat.title, description: feat.raw || '' });
      setFormOpen(true);
    });
  };

  const saveFeat = async () => {
    if (!form.title.trim() || !form.description.trim() || saving()) return;
    setSaving(true);
    const payload = { title: form.title, description: form.description };
    const result = editingId()
      ? await changeFeatRequest(appState.accessToken, character().provider, character().id, editingId(), payload)
      : await createFeatRequest(appState.accessToken, character().provider, character().id, payload);
    if (isSuccessResponse(result)) {
      closeForm();
      await props.onReloadCharacter?.();
    }
    setSaving(false);
  };

  const removeFeat = async (event, feat) => {
    event.stopPropagation();
    if (saving()) return;

    setSaving(true);
    const result = await removeFeatRequest(appState.accessToken, character().provider, character().id, feat.id);
    if (isSuccessResponse(result)) await props.onReloadCharacter?.();
    setSaving(false);
  };

  const updateState = async (feat, payload) => {
    if (saving()) return;
    setSaving(true);
    const result = await updateFeatStateRequest(appState.accessToken, character().provider, character().id, feat.id, payload);
    if (isSuccessResponse(result)) await props.onReloadCharacter?.();
    setSaving(false);
  };

  const updateSingleValue = (feat, value) => updateState(feat, { value });
  const updateManyValues = (feat, value) => {
    const current = Array.isArray(feat.value) ? feat.value : [];
    updateState(feat, { value: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
  };

  const diceLimit = (feat) => Number(feat.dice_settings?.limit || 0);
  const diceType = (feat) => `D${feat.dice_settings?.value}`;
  const diceSlots = (feat) => {
    const limit = diceLimit(feat);
    return Array.from({ length: limit + ((feat.dices || []).length >= limit ? 1 : 0) });
  };

  const persistFeatDice = async (feat, dices) => {
    const result = await updateFeatStateRequest(
      appState.accessToken,
      character().provider,
      character().id,
      feat.id,
      { dices }
    );
    if (isSuccessResponse(result)) await props.onReloadCharacter?.();
  };

  const rollFeatDie = async (feat, index) => {
    if (saving()) return;
    setSaving(true);
    const result = await createCharacterRollRequest(
      appState.accessToken,
      character().id,
      `/roll d${feat.dice_settings.value}`
    );
    const value = result.result?.[0]?.result?.total;
    if (value !== undefined) {
      const dices = [...(feat.dices || [])];
      if (index < dices.length) dices[index] = value;
      else dices.push(value);
      await persistFeatDice(feat, dices);
    }
    setSaving(false);
  };

  const removeFeatDie = async (feat, index) => {
    if (saving()) return;
    setSaving(true);
    await persistFeatDice(feat, (feat.dices || []).filter((_, diceIndex) => diceIndex !== index));
    setSaving(false);
  };

  const tokensMax = (feat) => {
    if (feat.tokens_max === 'none') return 1000;
    if (feat.tokens_max === 'level') return character().level;
    if (feat.tokens_max === 'proficiency') return character().proficiency;
    if (feat.tokens_max === 'tier') return character().tier;
    if (feat.tokens_max === 'spellcast') {
      const values = (character().spellcast_traits || []).map((trait) => (character().modified_traits?.[trait] || 0) + (character().spell_bonus || 0));
      return Math.max(...values, 1);
    }
    if (character().modified_traits?.[feat.tokens_max] !== undefined) return character().modified_traits[feat.tokens_max];
    return Number.parseInt(feat.tokens_max, 10) || 0;
  };

  const remainingUses = (feat) => feat.limit === 0
    ? -(feat.used_count || 0)
    : feat.limit - (feat.used_count === null ? feat.limit : feat.used_count || 0);

  const priceText = (feat) => Object.entries(feat.price || {}).map(([slug, value]) => {
    const label = i18n().price[slug] || slug.toUpperCase();
    return PRICE_WITHOUT_VALUE.includes(slug) || value === null ? label : `${label} ${value}`;
  }).join(', ');

  const daggerheartResources = createMemo(() => ({
    armor: {
      attribute: 'spent_armor_slots',
      free: character().armor_slots - character().spent_armor_slots,
      modifier: 1
    },
    health: {
      attribute: 'health_marked',
      free: character().health_max - character().health_marked,
      modifier: 1
    },
    hope: {
      attribute: 'hope_marked',
      free: character().hope_marked,
      modifier: -1
    },
    stress: {
      attribute: 'stress_marked',
      free: character().stress_max - character().stress_marked,
      modifier: 1
    }
  }));

  const daggerheartPrice = (feat) => character().provider === 'daggerheart'
    && feat.price
    && Object.keys(feat.price).length > 0
    && Object.keys(feat.price).every((slug) => daggerheartResources()[slug]);

  const canSpendDaggerheartPrice = (feat) => daggerheartPrice(feat)
    && Object.entries(feat.price).every(([slug, value]) => daggerheartResources()[slug].free >= value);

  const spendDaggerheartPrice = async (event, feat) => {
    event.stopPropagation();
    if (!canSpendDaggerheartPrice(feat) || saving()) return;

    const payload = {};
    for (const [slug, value] of Object.entries(feat.price)) {
      const resource = daggerheartResources()[slug];
      payload[resource.attribute] = character()[resource.attribute] + (value * resource.modifier);
    }

    setSaving(true);
    const result = await updateFeatResourcesRequest(
      appState.accessToken,
      character().provider,
      character().id,
      payload
    );
    if (isSuccessResponse(result)) props.onReplaceCharacter?.(result.character);
    setSaving(false);
  };

  return (
    <section class="feats">
      <Show when={groups().length > 1}>
        <div class="feats-toolbar">
          <Select
            aria-label={i18n().settings}
            options={{ grouped: i18n().grouped, all: i18n().all }}
            value={settings().view}
            onChange={(view) => saveSettings({ view })}
          />
          <Checkbox label={i18n().passive} checked={settings().showPassive} onChange={(showPassive) => saveSettings({ showPassive })} />
          <Checkbox label={i18n().expandAll} checked={settings().expandAll} onChange={(expandAll) => saveSettings({ expandAll })} />
        </div>
        <Show when={settings().view === 'grouped'}>
          <div class="feat-groups" role="tablist" aria-label={i18n().source}>
            <For each={groups()}>{(group) =>
              <button
                type="button"
                class="feat-group"
                classList={{ active: group.id === activeGroupId() }}
                role="tab"
                aria-selected={group.id === activeGroupId()}
                onClick={() => setActiveGroupId(group.id)}
              >
                {group.title}
                <span>{visibleFeatsInGroup(group).length}</span>
                <Show when={hiddenFeatsInGroup(group).length > 0}>
                  <small>+{hiddenFeatsInGroup(group).length} {i18n().hidden}</small>
                </Show>
              </button>
            }</For>
          </div>
        </Show>
      </Show>
      <Show when={settings().view === 'all' || activeGroupId() === 'personal'}>
        <div class="feats-add-row">
          <Button class="feats-add" onClick={addFeat}>{i18n().add}</Button>
        </div>
      </Show>
      <Show when={formOpen()}>
        <div class="form-panel">
          <Input label={i18n().title} value={form.title} onInput={(title) => setForm('title', title)} />
          <TextArea
            label={i18n().description}
            hint={i18n().markdownHelp}
            rows="6"
            value={form.description}
            onInput={(description) => setForm('description', description)}
          />
          <div class="form-actions">
            <Button variant="ghost" disabled={saving()} onClick={closeForm}>{i18n().cancel}</Button>
            <Button disabled={saving() || !form.title.trim() || !form.description.trim()} onClick={saveFeat}>{i18n().save}</Button>
          </div>
        </div>
      </Show>
      <Show when={filteredFeats().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
        <div class="feat-list">
          <For each={filteredFeats()}>
            {(feat) => {
              const RefreshIcon = REFRESH_ICONS[feat.limit_refresh];
              const dc20Maneuver = () => character()?.provider === 'dc20' && feat.origin === 'maneuver';

              return (
                <article
                  class="feat-card"
                  classList={{ expanded: isExpanded(feat), passive: feat.kind === 'update_result' }}
                >
                  <div class="feat-heading">
                    <button type="button" class="feat-expand" aria-expanded={isExpanded(feat)} onClick={() => toggleExpanded(feat)}>
                      <div class="feat-title">
                        <strong>{feat.title}</strong>
                        <Show when={settings().view === 'all' || feat.amount > 1 || !daggerheartPrice(feat) && feat.price && Object.keys(feat.price).length > 0}>
                          <div class="feat-meta">
                            <Show when={settings().view === 'all'}><span>{sourceTitle(feat)}</span></Show>
                            <Show when={feat.amount > 1}><span>×{feat.amount}</span></Show>
                            <Show when={!daggerheartPrice(feat) && feat.price && Object.keys(feat.price).length > 0}>
                              <span>{priceText(feat)}</span>
                            </Show>
                          </div>
                        </Show>
                      </div>
                    </button>
                    <div class="feat-actions">
                      <Show when={feat.origin === 'character'}>
                        <Button size="small" variant="ghost" onClick={(event) => editFeat(event, feat)}>{i18n().edit}</Button>
                        <Button size="small" variant="danger" disabled={saving()} onClick={(event) => removeFeat(event, feat)}>{i18n().delete}</Button>
                      </Show>
                      <Show when={daggerheartPrice(feat)}>
                        <button
                          type="button"
                          class="feat-price"
                          classList={{ available: canSpendDaggerheartPrice(feat) }}
                          disabled={saving() || !canSpendDaggerheartPrice(feat)}
                          title={i18n().spend}
                          onClick={(event) => spendDaggerheartPrice(event, feat)}
                        >
                          {priceText(feat)}
                        </button>
                      </Show>
                      <Show when={feat.limit !== undefined}>
                        <div class="feat-limit" onClick={(event) => event.stopPropagation()}>
                          <div class="feat-counter">
                            <Button
                              size="small"
                              disabled={saving() || (feat.limit !== 0 && feat.used_count === feat.limit)}
                              onClick={() => updateState(feat, { used_count: (feat.used_count || 0) + 1 })}
                            >−</Button>
                            <span class="feat-count-value">
                              <span>{remainingUses(feat)}</span>
                              <Show when={RefreshIcon && i18n().refresh[feat.limit_refresh]}>
                                <span
                                  class="feat-refresh"
                                  title={i18n().refresh[feat.limit_refresh]}
                                  aria-label={i18n().refresh[feat.limit_refresh]}
                                >
                                  <RefreshIcon />
                                </span>
                              </Show>
                            </span>
                            <Button
                              size="small"
                              disabled={saving() || (feat.limit !== 0 && feat.used_count !== null && (!feat.used_count || feat.used_count <= 0))}
                              onClick={() => updateState(feat, { used_count: (feat.used_count === null ? feat.limit : feat.used_count) - 1 })}
                            >+</Button>
                          </div>
                          <Show when={!RefreshIcon && feat.limit_refresh && i18n().refresh[feat.limit_refresh]}>
                            <small>{i18n().refresh[feat.limit_refresh]}</small>
                          </Show>
                        </div>
                      </Show>
                      <button
                        type="button"
                        class="feat-chevron-button"
                        aria-label={isExpanded(feat) ? i18n().collapse : i18n().expand}
                        aria-expanded={isExpanded(feat)}
                        onClick={() => toggleExpanded(feat)}
                      >
                        <ChevronDown class="disclosure-chevron" />
                      </button>
                    </div>
                  </div>
                  <Show when={isExpanded(feat)}>
                    <div class="feat-content">
                      <Show when={feat.tags && Object.keys(feat.tags).length > 0}>
                        <div class="feat-tags">
                          <For each={Object.values(feat.tags)}>
                            {(tag) =>
                              <span>{tag}</span>
                            }
                          </For>
                        </div>
                      </Show>
                      <Show when={feat.tokens !== undefined}>
                        <div class="feat-resource">
                          <span>{i18n().tokens}</span>
                          <Button size="small" disabled={saving() || feat.tokens <= 0} onClick={() => updateState(feat, { tokens: feat.tokens - 1 })}>−</Button>
                          <strong>{feat.tokens}<Show when={tokensMax(feat) !== 1000}> / {tokensMax(feat)}</Show></strong>
                          <Button size="small" disabled={saving() || feat.tokens >= tokensMax(feat)} onClick={() => updateState(feat, { tokens: feat.tokens + 1 })}>+</Button>
                        </div>
                      </Show>
                      <Show when={dc20Maneuver()}><Dc20Range value={feat.info?.range} /></Show>
                      <p class="markdown-content feat-description" innerHTML={feat.description || ''} />{/* eslint-disable-line solid/no-innerhtml */}
                      <Switch>
                        <Match when={feat.kind === 'text'}>
                          <TextArea
                            rows="4"
                            value={featValues()[feat.id] || ''}
                            onInput={(value) => setFeatValues((current) => ({ ...current, [feat.id]: value }))}
                          />
                          <div class="feat-value-actions">
                            <Button size="small" disabled={saving()} onClick={() => updateSingleValue(feat, featValues()[feat.id])}>{i18n().save}</Button>
                          </div>
                        </Match>
                        <Match when={['static_list', 'one_from_list'].includes(feat.kind) && feat.options}>
                          <Select
                            options={Object.fromEntries(Object.entries(feat.options).map(([key, value]) => [key, localize(value, locale())]))}
                            value={feat.value}
                            onChange={(value) => updateSingleValue(feat, value)}
                          />
                        </Match>
                        <Match when={feat.kind === 'many_from_list' && feat.options}>
                          <Select
                            multiple
                            options={Object.fromEntries(Object.entries(feat.options).map(([key, value]) => [key, localize(value, locale())]))}
                            maxSelected={feat.max_selected ?? undefined}
                            value={feat.value || []}
                            onChange={(_, option) => updateManyValues(feat, option.value)}
                          />
                        </Match>
                      </Switch>
                      <Show when={feat.modifiers && Object.keys(feat.modifiers).length > 0}>
                        <div class="feat-modifiers">
                          <For each={Object.entries(feat.modifiers)}>
                            {([slug, value]) =>
                              <Show when={modifierMapping()[slug]}>
                                <span>{modifierMapping()[slug]} {value > 0 ? `+${value}` : value}</span>
                              </Show>
                            }
                          </For>
                        </div>
                      </Show>
                      <Show when={feat.dice_settings}>
                        <div class="feat-dice-list">
                          <For each={diceSlots(feat)}>
                            {(_, index) => {
                              const value = () => feat.dices?.[index()];
                              const isReserve = () => index() === diceLimit(feat);
                              const actionLabel = () => value() === undefined ? i18n().rollDie : i18n().rerollDie;

                              return (
                                <div class="feat-die" classList={{ reserve: isReserve() }}>
                                  <RollDie
                                    type={diceType(feat)}
                                    value={value()}
                                    disabled={saving()}
                                    ariaLabel={actionLabel()}
                                    title={actionLabel()}
                                    onReroll={() => rollFeatDie(feat, index())}
                                  />
                                  <Show when={value() !== undefined}>
                                    <button
                                      type="button"
                                      class="feat-die-remove"
                                      disabled={saving()}
                                      aria-label={i18n().removeDie}
                                      title={i18n().removeDie}
                                      onClick={() => removeFeatDie(feat, index())}
                                    >×</button>
                                  </Show>
                                  <Show when={isReserve()}><small>{i18n().reserve}</small></Show>
                                </div>
                              );
                            }}
                          </For>
                        </div>
                      </Show>
                      <Show when={feat.continious}>
                        <Checkbox
                          label={i18n().active}
                          checked={feat.active}
                          disabled={saving() || activationBlocked(feat)}
                          onChange={(active) => updateState(feat, { active })}
                        />
                      </Show>
                      <Show when={dc20Maneuver()}>
                        <Dc20Enhancements items={feat.info?.enhancements} />
                      </Show>
                      <Show when={!dc20Maneuver() && feat.info?.range}>
                        <p class="feat-detail">{localize(feat.info.range, locale())}</p>
                      </Show>
                      <Show when={!dc20Maneuver() && feat.info?.enhancements?.length > 0}>
                        <div class="feat-enhancements">
                          <For each={feat.info.enhancements}>
                            {(enhancement) =>
                              <div>
                                <strong>{localize(enhancement.name, locale())}</strong>
                                <p>{localize(enhancement.description, locale())}</p>
                              </div>
                            }
                          </For>
                        </div>
                      </Show>
                    </div>
                  </Show>
                </article>
              );
            }}
          </For>
        </div>
      </Show>
    </section>
  );
};
