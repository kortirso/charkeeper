import { createMemo, createResource, createSignal, For, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Edit } from '../../../assets';
import {
  Button, CharacterAvatar, CharacterHealth, CharacterKeyStats, Checkbox, Combat, createSheet,
  DisclosureCard, Input, SectionHeading, Select, TextArea
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, sortByName } from '../../../helpers';
import config from '../../../data/pathfinder2.json';
import {
  createCompanion, fetchCompanion, fetchCompanionFeats, removeCompanion, updateCompanion, updateCompanionProfile, upgradeAnimal
} from './api';

const TRANSLATION = {
  en: {
    name: "Companion's name",
    create: 'Create',
    pet: 'Pet',
    familiar: 'Familiar',
    save: 'Save',
    edit: 'Edit companion',
    remove: 'Delete',
    cancel: 'Cancel',
    avatar: 'Avatar',
    armor: 'Armor class',
    perception: 'Perception',
    speed: 'Speed',
    skills: 'Skills',
    saves: 'Saving throws',
    abilities: 'Abilities',
    upgrade: 'Upgrade',
    loading: 'Loading companion…',
    speeds: {
      fly: 'Fly speed',
      swim: 'Swim speed',
      climb: 'Climb speed',
      burrow: 'Burrow speed'
    },
    caption: 'Caption',
    pets: 'Pets feats',
    familiars: 'Familiar feats',
    animalName: "Animal companion's name",
    kind: 'Animal kind',
    attacks: 'Attacks',
    support: 'Support',
    special: 'Special attack',
    animals: {
      ape: 'Ape',
      arboreal_sapling: 'Arboreal Sapling',
      badger: 'Badger',
      bat: 'Bat',
      bear: 'Bear',
      bird: 'Bird',
      boar: 'Boar',
      cat: 'Cat',
      crocodile: 'Crocodile',
      dromaeosaur: 'Dromaeosaur',
      horse: 'Horse',
      riding_drake: 'Riding Drake',
      scorpion: 'Scorpion',
      shark: 'Shark',
      snake: 'Snake',
      wolf: 'Wolf'
    },
    sizes: {
      tiny: 'Tiny size',
      small: 'Small size',
      medium: 'Medium size',
      large: 'Large size'
    },
    ages: {
      young: 'Young',
      mature: 'Mature',
      nimble: 'Nimble',
      savage: 'Savage'
    },
    specialization: 'Specialization',
    specializations: {
      ambusher: 'Ambusher',
      bully: 'Bully',
      daredevil: 'Daredevil',
      racer: 'Racer',
      tracker: 'Tracker',
      wrecker: 'Wrecker'
    }
  },
  ru: {
    name: 'Имя любимца',
    create: 'Добавить',
    pet: 'Любимец',
    familiar: 'Фамильяр',
    save: 'Сохранить',
    edit: 'Редактировать спутника',
    remove: 'Удалить',
    cancel: 'Отмена',
    avatar: 'Аватар',
    armor: 'Класс брони',
    perception: 'Внимание',
    speed: 'Скорость',
    skills: 'Навыки',
    saves: 'Спасброски',
    abilities: 'Характеристики',
    upgrade: 'Улучшить',
    loading: 'Загрузка спутника…',
    speeds: {
      fly: 'Скорость полёта',
      swim: 'Скорость плавания',
      climb: 'Скорость лазания',
      burrow: 'Скорость рытья'
    },
    caption: 'Описание',
    pets: 'Черты любимца',
    familiars: 'Черты фамильяра',
    animalName: 'Имя верного зверя',
    kind: 'Вид верного зверя',
    attacks: 'Атаки',
    support: 'Поддержка',
    special: 'Особая атака',
    animals: {
      shark: 'Акула',
      badger: 'Барсук',
      wolf: 'Волк',
      dromaeosaur: 'Дромеозавр',
      riding_drake: 'Ездовой дрейк',
      snake: 'Змея',
      boar: 'Кабан',
      cat: 'Кошка',
      crocodile: 'Крокодил',
      arboreal_sapling: 'Лесовик-росток',
      bat: 'Летучая мышь',
      horse: 'Лошадь',
      bear: 'Медведь',
      ape: 'Примат',
      bird: 'Птица',
      scorpion: 'Скорпион'
    },
    sizes: {
      tiny: 'Крошечный размер',
      small: 'Небольшой размер',
      medium: 'Средний размер',
      large: 'Крупный размер'
    },
    ages: {
      young: 'Молодой',
      mature: 'Взрослый',
      nimble: 'Ловкий',
      savage: 'Лютый'
    },
    specialization: 'Специализация',
    specializations: {
      ambusher: 'Засадный боец',
      bully: 'Загонщик',
      daredevil: 'Смельчак',
      racer: 'Бегун',
      tracker: 'Ищейка',
      wrecker: 'Крушитель'
    }
  },
  es: {
    name: 'Nombre del compañero',
    create: 'Crear',
    pet: 'Mascota',
    familiar: 'Familiar',
    save: 'Guardar',
    edit: 'Editar compañero',
    remove: 'Eliminar',
    cancel: 'Cancelar',
    avatar: 'Avatar',
    armor: 'Clase de armadura',
    perception: 'Percepción',
    speed: 'Velocidad',
    skills: 'Habilidades',
    saves: 'Salvaciones',
    abilities: 'Atributos',
    upgrade: 'Mejorar',
    loading: 'Cargando compañero…',
    speeds: {
      fly: 'Velocidad de vuelo',
      swim: 'Velocidad de nado',
      climb: 'Velocidad de trepar',
      burrow: 'Velocidad de excavar'
    },
    caption: 'Comentario',
    pets: 'Proesas de mascota',
    familiars: 'Proesas de familiar',
    animalName: 'Nombre del animal',
    kind: 'Especie animal',
    attacks: 'Ataques',
    support: 'Apoyo',
    special: 'Ataque especial',
    animals: {
      ape: 'Simio',
      arboreal_sapling: 'Brote arbóreo',
      badger: 'Tejón',
      bat: 'Murciélago',
      bear: 'Oso',
      bird: 'Pájaro',
      boar: 'Cerdo',
      cat: 'Gato',
      crocodile: 'Cocodrilo',
      dromaeosaur: 'Dromeosauro',
      horse: 'Caballo',
      riding_drake: 'Pato de carga',
      scorpion: 'Escorpión',
      shark: 'Tiburón',
      snake: 'Serpiente',
      wolf: 'Lobo'
    },
    sizes: {
      tiny: 'Tamaño diminuto',
      small: 'Tamaño pequeño',
      medium: 'Tamaño mediano',
      large: 'Tamaño grande'
    },
    ages: {
      young: 'Joven',
      mature: 'Adulto',
      nimble: 'Ágil',
      savage: 'Salvaje'
    },
    specialization: 'Especialización',
    specializations: {
      ambusher: 'Emboscador',
      bully: 'Matón',
      daredevil: 'Temerario',
      racer: 'Corredor',
      tracker: 'Rastreador',
      wrecker: 'Destructor'
    }
  }
};

const signed = (value) => value > 0 ? `+${value}` : value ?? '—';

export const Pathfinder2Companion = (props) => {
  const [form, setForm] = createStore({ name: '', kind: '', caption: '', file: undefined });
  const [pending, setPending] = createSignal(false);

  const { Sheet, openSheet, closeSheet } = createSheet();
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const animal = () => Boolean(props.animal);
  const characterId = () => props.character.id;

  const [companion, { mutate: setCompanion }] = createResource(
    () => [characterId(), animal()],
    async ([id, isAnimal]) => {
      const result = await fetchCompanion(appState.accessToken, id, isAnimal);
      return result[isAnimal ? 'animal' : 'pet'] || null;
    }
  );

  const [featsResponse] = createResource(() => !animal() && characterId(), () => fetchCompanionFeats(appState.accessToken));
  const feats = (kind) => featsResponse()?.feats?.filter((feat) => feat.origin === kind) || [];

  const petKinds = createMemo(() => ({
    ...(props.character.can_have_pet ? { pet: i18n().pet } : {}),
    ...(props.character.can_have_familiar ? { familiar: i18n().familiar } : {})
  }));

  const kindOptions = () => animal() ? i18n().animals : petKinds();
  const selectedKind = () => form.kind || (!animal() ? Object.keys(petKinds()).at(-1) : undefined);
  const upgrades = () => ({ young: ['mature'], mature: ['nimble', 'savage'] })[companion()?.age] || [];

  const runMutation = async (request, args, apply) => {
    if (pending()) return;

    setPending(true);
    try {
      apply(await request(...args));
    } finally {
      setPending(false);
    }
  };

  const requestArgs = () => [appState.accessToken, characterId(), animal()];
  const applyCompanion = (result) => {
    const record = result.animal || result.pet;
    if (record) setCompanion(record);
    return Boolean(record);
  };

  const create = () => runMutation(
    createCompanion,
    [...requestArgs(), { name: form.name.trim(), kind: selectedKind() }],
    applyCompanion
  );

  const save = (payload, reloadCharacter = false) => {
    const reload = props.onReloadCharacter;
    return runMutation(updateCompanion, [...requestArgs(), payload], (result) => {
      if (applyCompanion(result) && reloadCharacter) reload();
    });
  };

  const startEditing = () => {
    setForm({ name: companion().name, caption: companion().caption || '', file: undefined });
    openSheet();
  };

  const saveProfile = () => {
    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('caption', form.caption);
    if (form.file) payload.append('file', form.file);
    return runMutation(updateCompanionProfile, [...requestArgs(), payload], (result) => {
      if (applyCompanion(result)) closeSheet();
    });
  };

  const remove = () => {
    const reload = props.onReloadCharacter;
    return runMutation(removeCompanion, requestArgs(), (result) => {
      if (result.result !== 'ok') return;
      setCompanion(null);
      setForm({ name: '', kind: '', caption: '', file: undefined });
      closeSheet();
      reload();
    });
  };

  const upgrade = (payload) => runMutation(
    upgradeAnimal,
    [appState.accessToken, characterId(), payload],
    applyCompanion
  );

  const damage = (amount) => {
    const temporary = Number(companion().health_temp || 0);
    save({ data: {
      health: Math.max(0, companion().health - Math.max(0, Math.trunc(amount) - temporary)),
      health_temp: Math.max(0, temporary - Math.trunc(amount))
    } });
  };

  const heal = (amount) => save({ data: { health: Math.min(companion().health_max, companion().health + Math.trunc(amount)) } });
  const changeTemporary = (delta) => save({ data: { health_temp: Math.max(0, Number(companion().health_temp || 0) + delta) } });

  const setFeat = (slug, enabled) => {
    const selected = companion().selected_feats || [];
    return save({ data: { selected_feats: enabled ? [...selected, slug] : selected.filter((item) => item !== slug) } }, true);
  };

  const roll = (command, title, bonus) => ({ provider: 'pathfinder2', command, title, bonus });
  const stats = createMemo(() => {
    const record = companion();
    if (!record) return [];
    return [
      { name: i18n().armor, value: record.armor_class },
      { name: i18n().perception, value: signed(record.perception), scenario: roll('/check initiative empty', i18n().perception, record.perception) },
      { name: i18n().speed, value: record.speed },
      ...Object.entries(record.speeds || {}).map(([slug, value]) => ({ name: i18n().speeds?.[slug] || slug, value }))
    ];
  });

  const bonuses = (values, labels, command) => Object.entries(values || {}).map(([slug, bonus]) => {
    const name = labels[slug] ? localize(labels[slug].name, locale()) : slug;
    return { name, value: signed(bonus), scenario: roll(`/check ${command} ${slug}`, name, bonus) };
  });

  const skillStats = () => sortByName(companion()?.skills || [], locale()).map((skill) => ({
    name: skill.name,
    value: signed(skill.modifier),
    scenario: roll(`/check skill "${skill.slug}"`, skill.name, skill.modifier)
  }));

  const companionType = () => animal()
    ? [i18n().ages[companion().age], i18n().animals[companion().kind], i18n().sizes[companion().size], i18n().specializations[companion().specialization]].filter(Boolean).join(' · ')
    : petKinds()[companion().data?.kind];

  return (
    <section class="pathfinder-panel" aria-busy={companion.loading}>
      <Show when={!companion.loading} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show
          when={companion()}
          fallback={
            <div class="pathfinder-panel">
              <Input label={animal() ? i18n().animalName : i18n().name} value={form.name} maxlength="50" onInput={(value) => setForm('name', value)} />
              <Show when={animal() || Object.keys(petKinds()).length > 1}>
                <Select label={i18n().kind} options={kindOptions()} value={selectedKind()} onChange={(value) => setForm('kind', value)} />
              </Show>
              <Button disabled={pending() || !form.name.trim() || !selectedKind()} onClick={create}>{i18n().create}</Button>
            </div>
          }
        >
          <header class="pathfinder-companion-heading">
            <CharacterAvatar avatar={companion().avatar} />
            <div>
              <h2>{companion().name}</h2>
              <p>{companionType()}</p>
              <Show when={companion().caption}><p>{companion().caption}</p></Show>
            </div>
            <button type="button" class="equipment-quick-action" title={i18n().edit} aria-label={i18n().edit} onClick={startEditing}>
              <Edit size={18} />
            </button>
          </header>
          <Show when={animal()}>
            <div class="pathfinder-actions">
              <For each={upgrades()}>
                {(age) => <Button variant="secondary" disabled={pending()} onClick={() => upgrade({ age })}>{i18n().upgrade} · {i18n().ages[age]}</Button>}
              </For>
              <Show when={!companion().specialization && ['nimble', 'savage'].includes(companion().age)}>
                <Select label={i18n().specialization} options={i18n().specializations} disabled={pending()} onChange={(value) => upgrade({ specialization: value })} />
              </Show>
            </div>
          </Show>
          <CharacterHealth
            value={companion().health}
            maximum={companion().health_max}
            temporary={companion().health_temp}
            onDamage={damage}
            onHeal={companion().health < companion().health_max ? heal : undefined}
            onTemporaryDecrease={!pending() && companion().health_temp > 0 ? () => changeTemporary(-1) : undefined}
            onTemporaryIncrease={pending() ? undefined : () => changeTemporary(1)}
          />
          <CharacterKeyStats raised items={stats()} onOpenRoll={props.onOpenRoll} />
          <Show when={animal()}>
            <Combat
              character={companion()}
              provider="pathfinder2"
              attackGroupTitle={i18n().attacks}
              config={{ rangeUnit: 'feet' }}
              onOpenRoll={props.onOpenRoll}
            />
            <Show when={companion().support}>
              <section class="companion-feature">
                <SectionHeading title={i18n().support} />
                <p class="text-sm">{companion().support}</p>
              </section>
            </Show>
            <Show when={companion().special}>
              <section class="companion-feature">
                <SectionHeading title={i18n().special}><span>{companion().special_price}</span></SectionHeading>
                <div class="markdown-content" innerHTML={companion().special} />{/* eslint-disable-line solid/no-innerhtml */}
              </section>
            </Show>
            <section class="pathfinder-panel">
              <SectionHeading title={i18n().abilities} />
              <CharacterKeyStats raised items={bonuses(companion().abilities, config.abilities, 'attr')} onOpenRoll={props.onOpenRoll} />
            </section>
          </Show>
          <section class="pathfinder-panel">
            <SectionHeading title={i18n().saves} />
            <CharacterKeyStats raised items={bonuses(companion().saving_throws_value, config.savingThrows, 'save')} onOpenRoll={props.onOpenRoll} />
          </section>
          <DisclosureCard title={i18n().skills}>
            <CharacterKeyStats raised items={skillStats()} onOpenRoll={props.onOpenRoll} />
          </DisclosureCard>
          <Show when={!animal()}>
            <For each={['pet', 'familiar']}>
              {(kind) =>
                <Show when={feats(kind).length && (kind === 'pet' || companion().data?.kind === 'familiar')}>
                  <DisclosureCard title={kind === 'pet' ? i18n().pets : i18n().familiars}>
                    <For each={feats(kind)}>
                      {(feat) =>
                        <section class="pathfinder-panel">
                          <Checkbox
                            label={feat.title}
                            checked={(companion().selected_feats || []).includes(feat.slug)}
                            disabled={pending()}
                            onChange={(checked) => setFeat(feat.slug, checked)}
                          />
                          <div class="markdown-content" innerHTML={feat.description} />{/* eslint-disable-line solid/no-innerhtml */}
                        </section>
                      }
                    </For>
                  </DisclosureCard>
                </Show>
              }
            </For>
          </Show>
        </Show>
      </Show>
      <Sheet padded title={i18n().edit} closeLabel={i18n().cancel}>
        <Show when={companion()}>
          <div class="pathfinder-panel">
            <Input label={i18n().name} value={form.name} maxlength="50" onInput={(value) => setForm('name', value)} />
            <TextArea label={i18n().caption} value={form.caption} maxlength="1000" onInput={(value) => setForm('caption', value)} />
            <Input type="file" label={i18n().avatar} accept="image/*" onInput={(_, event) => setForm('file', event.currentTarget.files[0])} />
            <div class="form-actions form-actions-split">
              <Button variant="danger" disabled={pending()} onClick={remove}>{i18n().remove}</Button>
              <Button disabled={pending() || !form.name.trim()} onClick={saveProfile}>{i18n().save}</Button>
            </div>
          </div>
        </Show>
      </Sheet>
    </section>
  );
};
