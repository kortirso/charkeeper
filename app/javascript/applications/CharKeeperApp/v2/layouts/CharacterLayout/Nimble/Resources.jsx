import { createMemo, createSignal } from 'solid-js';

import { Edit } from '../../../assets';
import {
  CharacterHealth, CharacterKeyStats, CharacterResourceBar, CharacterResourceSection, Checkbox, createSheet, RestButton
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, signed } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    decrease: 'Spend',
    hitDice: 'Hit dice',
    increase: 'Restore',
    wounds: 'Wounds',
    armor: 'Defense',
    armorAndShield: 'Armor / Shield',
    armorSettings: 'Defense settings',
    close: 'Back',
    separateShield: 'Shield blocks damage separately',
    size: 'Size',
    initiative: 'Initiative',
    speed: 'Speed'
  },
  ru: {
    decrease: 'Потратить',
    hitDice: 'Кости хитов',
    increase: 'Восстановить',
    wounds: 'Раны',
    armor: 'Защита',
    armorAndShield: 'Доспех / Щит',
    armorSettings: 'Настройки защиты',
    close: 'Назад',
    separateShield: 'Щит блокирует урон отдельно',
    size: 'Размер',
    initiative: 'Инициатива',
    speed: 'Скорость'
  },
  es: {
    decrease: 'Gastar',
    hitDice: 'Dados de golpe',
    increase: 'Restaurar',
    wounds: 'Heridas',
    armor: 'Defensa',
    armorAndShield: 'Armadura / Escudo',
    armorSettings: 'Ajustes de defensa',
    close: 'Volver',
    separateShield: 'El escudo bloquea el daño por separado',
    size: 'Tamaño',
    initiative: 'Iniciativa',
    speed: 'Velocidad'
  }
};

export const NimbleResources = (props) => {
  const [pendingSeparateShield, setPendingSeparateShield] = createSignal();

  const [locale] = useAppLocale();
  const [appState] = useAppState();
  const { Sheet: ArmorSheet, openSheet: openArmorSheet, closeSheet: closeArmorSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};
  const availableHitDice = () => Math.max(
    Number(props.character.hit_die_max || 0) - Number(props.character.hit_die_spent || 0), 0
  );

  const armorSettings = (
    <button
      type="button"
      class="character-stat-settings"
      aria-label={i18n().armorSettings}
      title={i18n().armorSettings}
      aria-haspopup="dialog"
      onClick={openArmorSheet}
    ><Edit size={18} /></button>
  );

  const keyStats = createMemo(() => [
    {
      name: props.character.separate_shield ? i18n().armorAndShield : i18n().armor,
      action: armorSettings,
      value: props.character.separate_shield
        ? `${props.character.armor ?? 0} / ${props.character.shield ?? 0}`
        : Number(props.character.armor || 0) + Number(props.character.shield || 0)
    },
    {
      name: i18n().initiative,
      value: signed(props.character.initiative),
      scenario: {
        provider: 'nimble',
        command: '/check initiative self',
        title: i18n().initiative,
        bonus: props.character.initiative,
        maxAdvantage: 10
      }
    },
    { name: i18n().speed, value: props.character.speed },
    { name: i18n().size, value: localize(config.sizes[props.character.size]?.name || {}, locale()) || props.character.size }
  ]);

  const updateCharacter = async (payload, onSuccess) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'nimble', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSuccess?.();
      }
    );
  };

  const toggleSeparateShield = async (value) => {
    setPendingSeparateShield(value);
    try {
      await updateCharacter({ separate_shield: value }, closeArmorSheet);
    } finally {
      setPendingSeparateShield(undefined);
    }
  };

  const damageHealth = (amount) => {
    const temporary = Number(health().temp || 0);
    const absorbed = Math.min(temporary, amount);

    return updateCharacter({
      health: {
        ...health(),
        current: Math.max(0, Number(health().current || 0) - (amount - absorbed)),
        temp: temporary - absorbed
      }
    });
  };

  const healHealth = (amount) => updateCharacter({
    health: {
      ...health(),
      current: Math.min(Number(health().max || 0), Number(health().current || 0) + amount)
    }
  });

  const changeTemporaryHealth = (direction) => updateCharacter({
    health: { ...health(), temp: Math.max(0, Number(health().temp || 0) + direction) }
  });

  return (
    <section class="character-health-resources">
      <CharacterKeyStats raised items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        minimum={1}
        temporary={health().temp}
        onMaximumChange={(max, onSuccess) => updateCharacter({
          health: { temp: 0, ...health(), max, current: Math.min(health().current, max) }
        }, onSuccess)}
        onDamage={damageHealth}
        onHeal={Number(health().current || 0) < Number(health().max || 0) ? healHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection character={props.character} onReplaceCharacter={props.onReplaceCharacter}>
        <CharacterResourceBar
          label={i18n().wounds}
          value={props.character.wounds_spent}
          maximum={props.character.wounds_max}
          track={false}
          decreaseLabel={i18n().decrease}
          increaseLabel={i18n().increase}
          onDecrease={props.character.wounds_spent > 0 ? () => updateCharacter({ wounds_spent: props.character.wounds_spent - 1 }) : undefined}
          onIncrease={props.character.wounds_spent !== props.character.wounds_max ? () => updateCharacter({ wounds_spent: props.character.wounds_spent + 1 }) : undefined}
        />
        <CharacterResourceBar
          label={`${i18n().hitDice} (d${props.character.hit_die ?? '—'})`}
          value={availableHitDice()}
          maximum={props.character.hit_die_max}
          track={false}
          decreaseLabel={i18n().decrease}
          increaseLabel={i18n().increase}
          onDecrease={availableHitDice() > 0 ? () => updateCharacter({ hit_die_spent: props.character.hit_die_spent + 1 }) : undefined}
          onIncrease={props.character.hit_die_spent > 0 ? () => updateCharacter({ hit_die_spent: props.character.hit_die_spent - 1 }) : undefined}
        />
      </CharacterResourceSection>
      <ArmorSheet padded title={i18n().armorSettings} closeLabel={i18n().close}>
        <Checkbox
          checked={pendingSeparateShield() ?? props.character.separate_shield}
          disabled={pendingSeparateShield() !== undefined}
          label={i18n().separateShield}
          onChange={toggleSeparateShield}
        />
      </ArmorSheet>
    </section>
  );
};
