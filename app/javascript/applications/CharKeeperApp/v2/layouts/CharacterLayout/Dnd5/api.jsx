import { apiRequest, options } from '../../../helpers';

const characterUrl = ({ provider, id }, resource) => `/frontend/${provider}/characters/${id}/${resource}.json`;

export const fetchSpells = (token, provider, maxLevel) => apiRequest({
  url: `/frontend/${provider}/spells.json?max_level=${maxLevel}`,
  options: options('GET', token)
});

export const fetchCharacterSpells = (token, character) => apiRequest({
  url: characterUrl(character, 'spells'),
  options: options('GET', token)
});

export const learnSpell = (token, character, spellId, target, ability) => apiRequest({
  url: characterUrl(character, 'spells'),
  options: options('POST', token, { spell_id: spellId, target_spell_class: target, spell_ability: ability })
});

export const updateSpell = (token, character, entryId, payload) => apiRequest({
  url: characterUrl(character, `spells/${entryId}`),
  options: options('PATCH', token, payload)
});

export const forgetSpell = (token, character, entry) => apiRequest({
  url: characterUrl(character, `spells/${entry.spell.id}`),
  options: options('DELETE', token, { character_spell_id: entry.id })
});
