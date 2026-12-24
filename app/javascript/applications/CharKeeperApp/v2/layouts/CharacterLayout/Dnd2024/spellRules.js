export const spellLevel = (spell) => Number(spell.level);

export const isArcanum = (slug, spell) => slug === 'warlock' && spellLevel(spell) > 5;

const onClassList = (character, slug, spell) => {
  const sources = spell.origin_values || [];
  if (sources.includes(slug)) return true;
  if (['rogue', 'fighter'].includes(slug)) return sources.includes('wizard');

  return slug === 'bard' && character.classes.bard >= 10 && spellLevel(spell) > 0
    && sources.some((source) => ['cleric', 'druid', 'wizard'].includes(source));
};

export const canLearn = (character, slug, spell) => {
  if (spellLevel(spell) > character.spell_classes[slug].max_spell_level) return false;
  if (!spellLevel(spell) && !character.spell_classes[slug].cantrips_amount) return false;

  return onClassList(character, slug, spell);
};
