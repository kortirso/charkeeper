import { localize, signed } from '../../../helpers';
import equipment from '../../../data/equipment.json';
import cosmere from '../../../data/cosmere.json';
import cthulhu7 from '../../../data/cthulhu7.json';
import daggerheart from '../../../data/daggerheart.json';
import dc20 from '../../../data/dc20.json';
import dnd5 from '../../../data/dnd5.json';
import dnd2024 from '../../../data/dnd2024.json';
import fallout from '../../../data/fallout.json';
import nimble from '../../../data/nimble.json';
import pathfinder2 from '../../../data/pathfinder2.json';

const TRANSLATION = {
  en: {
    gold: 'gp',
    silver: 'sp',
    copper: 'cp',
    gmPrice: 'Set by the GM'
  },
  ru: {
    gold: 'зм',
    silver: 'см',
    copper: 'мм',
    gmPrice: 'На усмотрение мастера'
  },
  es: {
    gold: 'po',
    silver: 'pp',
    copper: 'pc',
    gmPrice: 'A criterio del DJ'
  }
};

const SYSTEMS = { cosmere, cthulhu7, daggerheart, dc20, dnd5, dnd2024: dnd5, fallout, nimble, pathfinder2 };
const DC20_DAMAGE = { b: 'bludge', p: 'pierce', s: 'slash' };
const FALLOUT_SKILLS = { energy_weapon: 'energy_weapons', explosive: 'explosives' };

export const itemPrice = (item, provider, locale) => {
  const price = item.data?.price;
  const labels = localize(TRANSLATION, locale);

  if (price == null) {
    if (provider !== 'daggerheart') return;

    // Daggerheart SRD, Average Costs (p. 35) gives ranges only for weapons and armor.
    const hasTierPrice = ['primary weapon', 'secondary weapon', 'armor'].includes(item.kind);
    const range = hasTierPrice && daggerheart.equipmentPrices[item.info?.tier];
    return range ? `≈ ${localize(range, locale)}` : labels.gmPrice;
  }

  if (provider === 'dc20') return `${price} ${labels.gold}`;

  if (['dnd5', 'dnd2024', 'pathfinder2'].includes(provider)) {
    if (price >= 100) return `${price / 100} ${labels.gold}`;
    if (price >= 10) return `${price / 10} ${labels.silver}`;
    return `${price} ${labels.copper}`;
  }

  return String(provider === 'fallout' ? price / 100 : price);
};

const join = (values, separator = ' · ') => values.filter((value) => value != null && value !== '').join(separator);
const readable = (key) => String(key).replace(/[_-]/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

// D&D captions can be maps. Other systems encode parameters in entries such as deadly-1d8 or recoil_6.
const traits = (values, system, locale) => {
  if (!values) return '';
  const entries = Array.isArray(values) ? values.map((key) => [key]) : Object.entries(values);
  return join(entries.map(([key, value]) => {
    if (value === false || typeof key !== 'string') return;

    const parameter = key.match(/^(.+)[-_]((?:\d*d)?\d+(?:\/\d+)?)$/);
    const slug = parameter?.[1] || key;
    const name = system.itemTraits?.[slug]?.name || equipment.traits[slug]?.name;
    const label = name ? localize(name, locale) : readable(slug);
    const detail = parameter?.[2] ?? value;
    return typeof detail === 'number' || typeof detail === 'string' ? `${label} (${detail})` : label;
  }), ', ');
};

const nimbleDefense = (ac, dexterity, labels) => {
  if (typeof ac !== 'string') return ac;

  return ac.replace(/MIN\(dex,\s*(\d+)\)/gi, `${dexterity} (${labels.max} $1)`).replace(/\bdex\b/gi, dexterity);
};

export const itemProperties = (item, provider, locale, labels, skills = []) => {
  const { kind, info = {}, data = {}, modifiers = {} } = item;
  const system = SYSTEMS[provider] || {};
  const localized = (value) => value && typeof value === 'object' ? localize(value, locale) : value;
  const name = (dictionary, key) => localized(dictionary?.[key]?.name);
  const modifier = (key) => item.item_modifiers?.[key]?.value ?? modifiers[key];
  const formatTraits = (values) => traits(values, system, locale);
  const trait = (key) => key === 'spellcast' ? labels.spellcast : name(system.traits, key);
  const damageType = (key) => {
    const slug = provider === 'dc20' ? DC20_DAMAGE[key] || key : key;
    return name(system.damageTypes, slug) || name(equipment.damageTypes, slug) || readable(slug);
  };
  const damage = (attack) => {
    const dice = provider === 'fallout' ? attack.rating : localized(attack.damage);
    const types = provider === 'fallout' ? attack.damage : attack.damage_types ?? attack.damage_type;
    const list = Array.isArray(types) ? types : String(types || '').split(/[-/]/);
    const bonus = Number(attack.damage_bonus);
    const amount = dice == null ? undefined : `${dice}${bonus ? signed(bonus) : ''}`;
    return join([amount, list.filter(Boolean).map(damageType).join(' / ')], ' ');
  };

  const category = name(system.weaponSkills, info.weapon_skill) || name(system.armorSkills, info.armor_skill);
  const attackType = name(equipment.attackTypes, info.type);
  const range = localized(info.range ?? info.distance ?? info.dist);
  const armor = kind === 'shield' || provider === 'pathfinder2' ? signed(info.ac) : info.ac;
  const properties = {
    type: join([category, attackType]) || name(equipment.kinds, kind),
    damage: damage(info),
    range: name(system.ranges, range) || range,
    hands: info.hands ?? info.burden,
    stealth: info.stealth === false ? labels.disadvantage : undefined,
    armor: provider === 'nimble' ? undefined : armor,
    strength: info.str_req,
    dexterity: info.dex_max ?? info.max_dex,
    tags: formatTraits(info.tags) || formatTraits(info.caption) || formatTraits(info.tooltips)
  };

  if (['dnd5', 'dnd2024', 'pathfinder2'].includes(provider) && range != null) {
    properties.range = /^[\d/]+$/.test(range) ? `${range} ${labels.feet}` : range;
  }

  switch (provider) {
    case 'dnd2024':
      properties.mastery = name(dnd2024.weaponMasteries, info.mastery);
      break;
    case 'pathfinder2':
      properties.group = name(system.weaponGroups, info.group) || name(system.armorGroups, info.group);
      properties.skillPenalty = info.skills_penalty;
      properties.speedPenalty = info.speed_penalty == null ? undefined : `${info.speed_penalty} ${labels.feet}`;
      break;
    case 'nimble':
      properties.trait = join([info.weapon_skill, info.alternative_weapon_skill].map((key) => name(system.abilities, key)), ' / ');
      properties.defense = nimbleDefense(armor, name(system.abilities, 'dex'), labels);
      properties.load = info.load;
      properties.reach = info.reach;
      properties.oneHanded = info.one_handed_str;
      break;
    case 'cosmere':
      properties.deflect = info.deflect;
      properties.expert = formatTraits(info.expert_tooltips);
      break;
    case 'daggerheart': {
      const alternative = info.versatile;
      properties.type = name(system.upgradeTypes, info.type) || properties.type;
      properties.trait = trait(info.trait);
      properties.score = modifier('armor_score');
      properties.thresholds = join([modifier('damage_thresholds.major'), modifier('damage_thresholds.severe')], ' / ');
      properties.feature = localized(info.feature);
      if (alternative) {
        properties.alternative = join([
          trait(alternative.trait), name(system.ranges, alternative.range),
          damage({ damage_type: info.damage_type, ...alternative })
        ]);
      }
      break;
    }
    case 'dc20': {
      const attack = name(equipment.attackTypes, info.range === 'ranged' ? 'range' : info.range);
      properties.type = name(system.combatExpertise, kind === 'shield' ? 'shield' : info.type) || attack || properties.type;
      properties.range = localized(info.distance);
      properties.style = join((info.styles || []).map((key) => name(system.weaponStyles, key)), ', ');
      const features = (info.features || []).filter((feature) => typeof feature === 'string');
      const counts = Object.fromEntries([...new Set(features)].map((key) => {
        const count = features.filter((feature) => feature === key).length;
        return [key, count > 1 ? '×' + count : true];
      }));
      if (modifier('save_advantages.agi') < 0) counts.Rigid = true;
      properties.tags = formatTraits(counts) || properties.tags;
      properties.precisionDefense = signed(modifier('pd_base'));
      properties.areaDefense = signed(modifier('ad_base'));
      properties.speed = signed(modifier('speeds.ground'));
      properties.spellAttack = signed(modifier('spell_attack'));
      properties.spellCheck = signed(modifier('spell_check'));
      break;
    }
    case 'fallout':
      properties.type = name(system.skills, FALLOUT_SKILLS[kind] || kind) || properties.type;
      properties.effects = formatTraits(info.effects);
      properties.qualities = formatTraits(info.qualities);
      properties.rate = info.rate;
      properties.rarity = data.rarity;
      break;
    case 'cthulhu7':
      properties.type = name(system.itemCategories, info.category) || properties.type;
      properties.skill = skills?.find((skill) => skill.slug === info.skill)?.name || name(system.weaponSkills, info.skill);
      properties.attacks = info.attacks;
      if (typeof range === 'string') properties.range = range === '-' ? undefined : range.replace(/ m$/, ` ${labels.meters}`);
      if (info.with_damage_bonus) properties.damage = join([properties.damage, labels.damageBonus], ' + ');
      break;
  }
  return properties;
};
