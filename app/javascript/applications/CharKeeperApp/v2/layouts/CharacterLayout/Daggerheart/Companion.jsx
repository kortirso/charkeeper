import { batch, createEffect, createMemo, createSignal, For, onCleanup, Show } from 'solid-js';

import { DiceIcon, Edit } from '../../../assets';
import { Bonuses, Button, CharacterAvatar, CharacterResourceSlots, createSheet, Input } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { DaggerheartExperience } from './Experience';
import {
  createDaggerheartCompanionRequest, fetchDaggerheartCompanionRequest, updateDaggerheartCompanionRequest
} from './api';

const DAMAGE = ['d6', 'd8', 'd10', 'd12'];
const DISTANCE = ['melee', 'very close', 'close', 'far'];
const MAX_FILE_SIZE = 1_000_000;

const TRAINING = [
  { key: 'intelligent', maximum: 3 },
  { key: 'light', maximum: 1 },
  { key: 'comfort', maximum: 1 },
  { key: 'armored', maximum: 1 },
  { key: 'vicious', maximum: 3 },
  { key: 'resilient', maximum: 3 },
  { key: 'bonded', maximum: 1 },
  { key: 'aware', maximum: 3 }
];

const TRANSLATION = {
  en: {
    attack: 'Attack',
    avatar: 'Avatar image',
    bonuses: 'Bonuses',
    cancel: 'Cancel',
    close: 'Back',
    create: 'Create companion',
    damage: 'Damage',
    decreaseDamage: 'Decrease damage die',
    decreaseDistance: 'Decrease attack range',
    distance: 'Range',
    distances: {
      melee: 'Melee',
      'very close': 'Very close',
      close: 'Close',
      far: 'Far'
    },
    edit: 'Edit companion',
    editAttack: 'Attack settings',
    empty: 'Create a companion to start tracking their stats and training.',
    evasion: 'Evasion',
    fileSize: 'The image must be smaller than 1 MB.',
    increaseDamage: 'Increase damage die',
    increaseDistance: 'Increase attack range',
    loading: 'Loading companion…',
    name: "Companion's name",
    rollDamage: 'Roll companion damage',
    save: 'Save changes',
    stress: 'Stress',
    training: 'Training',
    trainingAvailable: 'Available training options',
    leveling: {
      intelligent: 'Intelligent',
      light: 'Light in the Dark',
      comfort: 'Creature Comfort',
      armored: 'Armored',
      vicious: 'Vicious',
      resilient: 'Resilient',
      bonded: 'Bonded',
      aware: 'Aware'
    },
    levelingDescriptions: {
      intelligent: 'Your companion gains a permanent +1 bonus to a Companion Experience of your choice.',
      light: 'Your character gains additional Hope.',
      comfort: 'Once per rest, when you take time during a quiet moment to give your companion love and attention, you can gain a Hope or you can both clear a Stress.',
      armored: 'When your companion takes damage, you can mark one of your Armor Slots instead of marking one of their Stress.',
      vicious: "Increase your companion's damage die or range by one step.",
      resilient: 'Your companion gains an additional Stress slot.',
      bonded: 'When you mark your last Hit Point, your companion rushes to your side to comfort you. Roll a number of d6s equal to their unmarked Stress slots and mark them. If any roll a 6, clear your last Hit Point and return to the scene.',
      aware: 'Your companion gains a permanent +2 bonus to their Evasion.'
    }
  },
  ru: {
    attack: 'Атака',
    avatar: 'Изображение питомца',
    bonuses: 'Бонусы',
    cancel: 'Отмена',
    close: 'Назад',
    create: 'Создать питомца',
    damage: 'Урон',
    decreaseDamage: 'Уменьшить кость урона',
    decreaseDistance: 'Уменьшить дистанцию атаки',
    distance: 'Дистанция',
    distances: {
      melee: 'Вплотную',
      'very close': 'Близко',
      close: 'Средне',
      far: 'Далеко'
    },
    edit: 'Изменить питомца',
    editAttack: 'Настройки атаки',
    empty: 'Создайте питомца, чтобы отслеживать его параметры и обучение.',
    evasion: 'Уклонение',
    fileSize: 'Размер изображения должен быть меньше 1 МБ.',
    increaseDamage: 'Увеличить кость урона',
    increaseDistance: 'Увеличить дистанцию атаки',
    loading: 'Загружаем питомца…',
    name: 'Имя питомца',
    rollDamage: 'Бросить урон питомца',
    save: 'Сохранить изменения',
    stress: 'Стресс',
    training: 'Обучение',
    trainingAvailable: 'Доступно улучшений',
    leveling: {
      intelligent: 'Умный',
      light: 'Свет во тьме',
      comfort: 'Утешение',
      armored: 'Бронированный',
      vicious: 'Свирепый',
      resilient: 'Устойчивый',
      bonded: 'Связанные',
      aware: 'Осторожность'
    },
    levelingDescriptions: {
      intelligent: 'Питомец получает постоянный бонус +1 к выбранной Опытности питомца.',
      light: 'Ваш персонаж получает дополнительную ячейку Надежды.',
      comfort: 'Раз за отдых в спокойный момент вы можете уделить питомцу внимание: получить Надежду или обоим снять по одному Стрессу.',
      armored: 'Когда питомец получает урон, вы можете отметить ячейку своей Брони вместо ячейки его Стресса.',
      vicious: 'Увеличьте кость урона или дистанцию атаки питомца на один шаг.',
      resilient: 'Питомец получает дополнительную ячейку Стресса.',
      bonded: 'Когда вы отмечаете последнюю Рану, питомец спешит к вам. Бросьте по d6 за каждую его свободную ячейку Стресса и отметьте их. Если выпадет 6, снимите последнюю Рану и вернитесь в сцену.',
      aware: 'Питомец получает постоянный бонус +2 к Уклонению.'
    }
  },
  es: {
    attack: 'Ataque',
    avatar: 'Imagen del compañero',
    bonuses: 'Bonificaciones',
    cancel: 'Cancelar',
    close: 'Volver',
    create: 'Crear compañero',
    damage: 'Daño',
    decreaseDamage: 'Reducir el dado de daño',
    decreaseDistance: 'Reducir el alcance del ataque',
    distance: 'Alcance',
    distances: {
      melee: 'Cuerpo a cuerpo',
      'very close': 'Muy cerca',
      close: 'Cerca',
      far: 'Lejos'
    },
    edit: 'Editar compañero',
    editAttack: 'Ajustes de ataque',
    empty: 'Crea un compañero para registrar sus estadísticas y entrenamiento.',
    evasion: 'Evasión',
    fileSize: 'La imagen debe pesar menos de 1 MB.',
    increaseDamage: 'Aumentar el dado de daño',
    increaseDistance: 'Aumentar el alcance del ataque',
    loading: 'Cargando compañero…',
    name: 'Nombre del compañero',
    rollDamage: 'Tirar el daño del compañero',
    save: 'Guardar cambios',
    stress: 'Estrés',
    training: 'Entrenamiento',
    trainingAvailable: 'Opciones de entrenamiento disponibles',
    leveling: {
      intelligent: 'Inteligente',
      light: 'Luz en la oscuridad',
      comfort: 'Consuelo',
      armored: 'Blindado',
      vicious: 'Feroz',
      resilient: 'Resistente',
      bonded: 'Vinculado',
      aware: 'Atento'
    },
    levelingDescriptions: {
      intelligent: 'Tu compañero obtiene un +1 permanente a una Experiencia de Compañero de tu elección.',
      light: 'Tu personaje obtiene una Esperanza adicional.',
      comfort: 'Una vez por descanso, durante un momento tranquilo, puedes ganar una Esperanza o ambos pueden limpiar un Estrés.',
      armored: 'Cuando tu compañero recibe daño, puedes marcar una ranura de tu Armadura en vez de una de su Estrés.',
      vicious: 'Aumenta un paso el dado de daño o el alcance de tu compañero.',
      resilient: 'Tu compañero obtiene una ranura de Estrés adicional.',
      bonded: 'Cuando marcas tu último Punto de Vida, tu compañero corre a tu lado. Lanza un d6 por cada ranura de Estrés libre y márcalas. Si sale un 6, limpia tu último Punto de Vida y vuelve a la escena.',
      aware: 'Tu compañero obtiene un +2 permanente a su Evasión.'
    }
  }
};

const BONUS_MAPPING = {
  en: {
    stress_max: 'Stress',
    evasion: 'Evasion',
    damage_bonus: 'Damage'
  },
  ru: {
    stress_max: 'Стресс',
    evasion: 'Уклонение',
    damage_bonus: 'Урон'
  },
  es: {
    stress_max: 'Estrés',
    evasion: 'Evasión',
    damage_bonus: 'Daño'
  }
};

export const DaggerheartCompanion = (props) => {
  const [companion, setCompanion] = createSignal(undefined);
  const [name, setName] = createSignal('');
  const [editing, setEditing] = createSignal(false);
  const [selectedFile, setSelectedFile] = createSignal(undefined);
  const [preview, setPreview] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();
  const { Sheet: AttackSheet, openSheet: openAttackSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const trainingUsed = createMemo(() => {
    const leveling = companion()?.leveling || {};
    return TRAINING.reduce((total, item) => total + Number(leveling[item.key] || 0), 0);
  });
  const trainingAvailable = createMemo(() => Math.max(0, Number(props.character.level || 1) - 1 - trainingUsed()));

  createEffect(() => {
    const characterId = props.character.id;
    setCompanion(undefined);

    fetchDaggerheartCompanionRequest(appState.accessToken, characterId).then((result) => {
      setCompanion(result.companion || null);
    });
  });

  onCleanup(() => {
    if (preview()) URL.revokeObjectURL(preview());
  });

  const clearForm = () => {
    if (preview()) URL.revokeObjectURL(preview());
    batch(() => {
      setEditing(false);
      setName('');
      setSelectedFile(undefined);
      setPreview(undefined);
    });
  };

  const openEditing = () => batch(() => {
    setName(companion().name);
    setEditing(true);
  });

  const selectAvatar = (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      event.currentTarget.value = '';
      return;
    }

    if (preview()) URL.revokeObjectURL(preview());
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const createCompanion = async (event) => {
    event.preventDefault();
    if (!name().trim() || pending()) return;

    setPending(true);
    const result = await createDaggerheartCompanionRequest(appState.accessToken, props.character.id, { name: name().trim() });
    performResponse(
      result,
      function() {
        batch(() => {
          setCompanion(result.companion);
          setName('');
          setPending(false);
        });
      },
      function() { // eslint-disable-line solid/reactivity
        setPending(false);
      }
    );
  };

  const updateCompanion = async (payload, reloadCharacter = false, asFormData = false) => {
    if (pending()) return false;
    setPending(true);

    const result = await updateDaggerheartCompanionRequest(appState.accessToken, props.character.id, payload, asFormData);
    let updated = false;
    performResponse(
      result,
      function() {
        setCompanion(result.companion);
        updated = true;
      }
    );

    setPending(false);
    if (updated && reloadCharacter) await props.onReloadCharacter?.();
    return updated;
  };

  const saveIdentity = async (event) => {
    event.preventDefault();
    if (!name().trim()) return;

    const payload = new FormData();
    if (name().trim() !== companion().name) payload.append('name', name().trim());
    if (selectedFile()) payload.append('file', selectedFile());

    if ([...payload.keys()].length === 0) {
      clearForm();
      return;
    }

    if (await updateCompanion(payload, false, true)) clearForm();
  };

  const changeStep = (key, values, direction) => {
    const index = values.indexOf(companion()[key]);
    const next = values[index + direction];
    if (next) updateCompanion({ [key]: next });
  };

  const updateTraining = async (item, value) => {
    const current = Number(companion().leveling[item.key] || 0);
    if (value > current && trainingAvailable() === 0) return;

    await updateCompanion({ leveling: { ...companion().leveling, [item.key]: value } }, true);
  };

  const updateExperience = (experience) => updateCompanion({ experience });

  const refreshCompanion = async () => {
    const result = await fetchDaggerheartCompanionRequest(appState.accessToken, props.character.id);
    if (result.companion) setCompanion(result.companion);
  };

  const damage = () => {
    const bonus = Number(companion().damage_bonus || 0);
    return `${props.character.proficiency}${companion().damage}${bonus === 0 ? '' : `${bonus > 0 ? '+' : ''}${bonus}`}`;
  };

  const openDamageRoll = () => props.onOpenRoll({
    kind: 'damage',
    provider: 'daggerheart',
    title: `${companion().name} · ${i18n().damage}`,
    formula: `${props.character.proficiency}${companion().damage}`,
    bonus: Number(companion().damage_bonus || 0)
  });

  return (
    <div class="daggerheart-companion">
      <Show when={companion() !== undefined} fallback={<div class="loading">{i18n().loading}</div>}>
        <Show
          when={companion()}
          fallback={
            <form class="form-panel daggerheart-companion-create" onSubmit={createCompanion}>
              <p class="empty-state">{i18n().empty}</p>
              <Input label={i18n().name} maxlength="50" value={name()} onInput={setName} required />
              <div class="form-actions">
                <Button disabled={!name().trim() || pending()} onClick={createCompanion}>{i18n().create}</Button>
              </div>
            </form>
          }
        >
          <div class="daggerheart-companion-summary">
            <section class="daggerheart-companion-identity">
              <Show
                when={!editing()}
                fallback={
                  <form class="daggerheart-companion-identity-form" onSubmit={saveIdentity}>
                    <div class="daggerheart-companion-avatar-preview">
                      <CharacterAvatar avatar={preview() || companion().avatar} />
                    </div>
                    <Input accept="image/jpeg,image/png" label={i18n().avatar} type="file" onChange={selectAvatar} />
                    <Input label={i18n().name} maxlength="50" value={name()} onInput={setName} required />
                    <div class="form-actions">
                      <Button size="small" variant="ghost" disabled={pending()} onClick={clearForm}>{i18n().cancel}</Button>
                      <Button size="small" disabled={!name().trim() || pending()} onClick={saveIdentity}>{i18n().save}</Button>
                    </div>
                  </form>
                }
              >
                <div class="daggerheart-companion-heading">
                  <CharacterAvatar avatar={companion().avatar} />
                  <strong>{companion().name}</strong>
                  <button
                    type="button"
                    class="daggerheart-companion-attack-settings"
                    aria-label={i18n().edit}
                    title={i18n().edit}
                    onClick={openEditing}
                  ><Edit size={18} /></button>
                </div>
                <CharacterResourceSlots
                  label={i18n().stress}
                  value={companion().stress_marked}
                  maximum={companion().stress_max}
                  onChange={(value) => updateCompanion({ stress_marked: value })}
                />
              </Show>
            </section>
            <section class="daggerheart-companion-combat">
              <div class="character-section-heading daggerheart-companion-combat-heading">
                <h2>{i18n().attack}</h2>
                <button
                  type="button"
                  class="daggerheart-companion-attack-settings"
                  aria-label={i18n().editAttack}
                  title={i18n().editAttack}
                  onClick={openAttackSheet}
                ><Edit size={18} /></button>
              </div>
              <div class="character-stat-grid character-stat-grid-three">
                <article class="character-stat">
                  <span class="character-stat-title">{i18n().evasion}</span>
                  <strong>{companion().evasion}</strong>
                </article>
                <article class="character-stat daggerheart-companion-upgrade-stat">
                  <span class="character-stat-title">{i18n().damage}</span>
                  <button
                    type="button"
                    class="daggerheart-companion-damage-roll"
                    aria-label={i18n().rollDamage}
                    title={i18n().rollDamage}
                    onClick={openDamageRoll}
                  >
                    <DiceIcon type={companion().damage.toUpperCase()} size={24} />
                    <strong>{damage()}</strong>
                  </button>
                </article>
                <article class="character-stat daggerheart-companion-upgrade-stat">
                  <span class="character-stat-title">{i18n().distance}</span>
                  <strong>{i18n().distances[companion().distance]}</strong>
                </article>
              </div>
            </section>
          </div>
          <DaggerheartExperience object={companion()} onUpdate={updateExperience} />
          <section class="daggerheart-companion-training">
            <div class="character-section-heading">
              <h2>{i18n().training}</h2>
              <span>{i18n().trainingAvailable}: <strong>{trainingAvailable()}</strong></span>
            </div>
            <div class="daggerheart-companion-training-grid">
              <For each={TRAINING}>
                {(item) =>
                  <div class="daggerheart-companion-training-item">
                    <CharacterResourceSlots
                      label={i18n().leveling[item.key]}
                      value={companion().leveling[item.key]}
                      maximum={item.maximum}
                      canIncrease={trainingAvailable() > 0}
                      onChange={(value) => updateTraining(item, value)}
                    />
                    <p>{i18n().levelingDescriptions[item.key]}</p>
                  </div>
                }
              </For>
            </div>
          </section>
          <section class="daggerheart-companion-bonuses">
            <div class="character-section-heading"><h2>{i18n().bonuses}</h2></div>
            <Bonuses
              character={companion()}
              mapping={BONUS_MAPPING}
              variables={['level']}
              onReloadCharacter={refreshCompanion}
            />
          </section>
        </Show>
      </Show>
      <AttackSheet title={i18n().editAttack} closeLabel={i18n().close}>
        <Show when={companion()}>
          <div class="daggerheart-companion-attack-form">
            <div class="daggerheart-companion-attack-row">
              <span>{i18n().damage}</span>
              <div>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={i18n().decreaseDamage}
                  disabled={pending() || companion().damage === DAMAGE[0]}
                  onClick={() => changeStep('damage', DAMAGE, -1)}
                >−</button>
                <strong>{damage()}</strong>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={i18n().increaseDamage}
                  disabled={pending() || companion().damage === DAMAGE[DAMAGE.length - 1]}
                  onClick={() => changeStep('damage', DAMAGE, 1)}
                >+</button>
              </div>
            </div>
            <div class="daggerheart-companion-attack-row">
              <span>{i18n().distance}</span>
              <div>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={i18n().decreaseDistance}
                  disabled={pending() || companion().distance === DISTANCE[0]}
                  onClick={() => changeStep('distance', DISTANCE, -1)}
                >−</button>
                <strong>{i18n().distances[companion().distance]}</strong>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={i18n().increaseDistance}
                  disabled={pending() || companion().distance === DISTANCE[DISTANCE.length - 1]}
                  onClick={() => changeStep('distance', DISTANCE, 1)}
                >+</button>
              </div>
            </div>
          </div>
        </Show>
      </AttackSheet>
    </div>
  );
};
