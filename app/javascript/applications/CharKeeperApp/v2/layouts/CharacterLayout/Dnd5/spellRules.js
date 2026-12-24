export const spellLevel = (spell) => Number(spell.level);

export const isArcanum = (slug, spell) => slug === 'warlock' && spellLevel(spell) > 5;

export const canPrepare = (character, slug) => slug !== 'innate' && (
  character.provider === 'dnd2024' || ['cleric', 'druid', 'paladin', 'artificer', 'wizard'].includes(slug)
);

// D&D 5 returns flat records. The record ID identifies a choice, spell_id identifies the catalog spell.
export const dnd5Spell = ({ id, name, level, slug, available_for, data }) => ({
  id, title: name, level, slug, origin_values: available_for, data
});

export const dnd5Entry = (entry) => ({
  ...entry,
  id: entry.spell_id ? entry.id : undefined,
  spell: dnd5Spell({ ...entry, id: entry.spell_id || entry.id })
});

export const canLearn = (character, slug, spell) => {
  const sources = spell.origin_values || [];
  const info = character.spell_classes[slug];
  if (spellLevel(spell) > info.max_spell_level) return false;
  if (character.provider === 'dnd5') return sources.includes(slug);
  if (!spellLevel(spell) && !info.cantrips_amount) return false;
  if (sources.includes(slug)) return true;
  if (['rogue', 'fighter'].includes(slug)) return sources.includes('wizard');

  return slug === 'bard' && character.classes.bard >= 10 && spellLevel(spell) > 0
    && sources.some((source) => ['cleric', 'druid', 'wizard'].includes(source));
};

export const preparationRule = (character, slug, level) => {
  const modern = character.provider === 'dnd2024';
  if (!character.spell_classes[slug]?.save_dc) return;
  if (slug === 'warlock' && level > 5) return modern ? 'arcanum' : undefined;
  if (slug === 'wizard') return modern && character.classes.wizard >= 5 ? 'memorize' : 'spellbook';
  if (['cleric', 'druid', 'artificer'].includes(slug)) return 'longRest';
  if (slug === 'paladin') return modern ? 'oneLongRest' : 'longRest';
  if (slug === 'ranger') return modern ? 'oneLongRest' : 'known';
  if (['bard', 'sorcerer', 'warlock', 'rogue', 'fighter'].includes(slug)) return modern ? 'levelUp' : 'known';
};
