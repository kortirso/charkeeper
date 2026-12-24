import { apiRequest, options } from '../../../helpers';

const characterUrl = (id, resource) => `/frontend/dnd2024/characters/${id}/${resource}.json`;

export const fetchCrafts = (token, id) => apiRequest({
  url: characterUrl(id, 'craft'),
  options: options('GET', token)
});

export const createCraft = (token, id, itemId, amount, price) => apiRequest({
  url: characterUrl(id, 'craft'),
  options: options('POST', token, { item_id: itemId, amount, price })
});

export const fetchTalents = (token, id) => apiRequest({
  url: characterUrl(id, 'talents'),
  options: options('GET', token)
});

export const learnTalent = (token, id, talentId, additional) => apiRequest({
  url: characterUrl(id, 'talents'),
  options: options('POST', token, { talent_id: talentId, additional })
});

export const fetchSpells = (token, maxLevel) => apiRequest({
  url: `/frontend/dnd2024/spells.json?max_level=${maxLevel}`,
  options: options('GET', token)
});

export const fetchSpellDescription = (token, id) => apiRequest({
  url: `/frontend/dnd2024/spells/${id}.json`,
  options: options('GET', token)
});

export const fetchCharacterSpells = (token, id) => apiRequest({
  url: characterUrl(id, 'spells'),
  options: options('GET', token)
});

export const learnSpell = (token, id, spellId, target, ability) => apiRequest({
  url: characterUrl(id, 'spells'),
  options: options('POST', token, { spell_id: spellId, target_spell_class: target, spell_ability: ability })
});

export const updateSpell = (token, id, entryId, payload) => apiRequest({
  url: characterUrl(id, `spells/${entryId}`),
  options: options('PATCH', token, payload)
});

export const forgetSpell = (token, id, entry) => apiRequest({
  url: characterUrl(id, `spells/${entry.feat_id}`),
  options: options('DELETE', token, { character_spell_id: entry.id })
});
