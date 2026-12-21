import { apiRequest, formDataOptions, options } from '../../../helpers';

const talentsUrl = (id) => `/frontend/pathfinder2/characters/${id}/talents`;

export const fetchPathfinderTalents = (token, id) => apiRequest({
  url: `${talentsUrl(id)}.json?all_selections=true`,
  options: options('GET', token)
});

export const addPathfinderTalent = (token, id, feat) => apiRequest({
  url: `${talentsUrl(id)}.json`,
  options: options('POST', token, { feat })
});

export const removePathfinderTalent = (token, id, selection) => apiRequest({
  url: `${talentsUrl(id)}/${selection.id}.json`,
  options: options('DELETE', token, { selection: { level: selection.level, type: selection.type } })
});

const characterUrl = (id) => `/frontend/pathfinder2/characters/${id}`;

export const fetchPathfinderSpells = (token) => apiRequest({
  url: '/frontend/pathfinder2/spells.json',
  options: options('GET', token)
});

export const fetchCharacterSpells = (token, id) => apiRequest({
  url: `${characterUrl(id)}/spells.json`,
  options: options('GET', token)
});

export const addCharacterSpell = (token, id, spellId, spell) => apiRequest({
  url: `${characterUrl(id)}/spells.json`,
  options: options('POST', token, { spell_id: spellId, spell })
});

export const updateCharacterSpell = (token, id, spellId, spell) => apiRequest({
  url: `${characterUrl(id)}/spells/${spellId}.json`,
  options: options('PATCH', token, { spell })
});

export const removeCharacterSpell = (token, id, spellId) => apiRequest({
  url: `${characterUrl(id)}/spells/${spellId}.json`,
  options: options('DELETE', token)
});

const companionUrl = (id, animal) => `${characterUrl(id)}/${animal ? 'animals' : 'companions'}`;

export const fetchCompanion = (token, id, animal) => apiRequest({
  url: `${companionUrl(id, animal)}.json`,
  options: options('GET', token)
});

export const fetchCompanionFeats = (token) => apiRequest({
  url: '/frontend/pathfinder2/pet_feats.json',
  options: options('GET', token)
});

export const createCompanion = (token, id, animal, payload) => apiRequest({
  url: `${companionUrl(id, animal)}.json`,
  options: options('POST', token, payload)
});

export const updateCompanion = (token, id, animal, payload) => apiRequest({
  url: `${companionUrl(id, animal)}.json`,
  options: options('PATCH', token, { [animal ? 'animal' : 'pet']: payload })
});

export const updateCompanionProfile = (token, id, animal, payload) => apiRequest({
  url: `${companionUrl(id, animal)}.json`,
  options: formDataOptions('PATCH', token, payload)
});

export const removeCompanion = (token, id, animal) => apiRequest({
  url: `${companionUrl(id, animal)}.json`,
  options: options('DELETE', token)
});

export const upgradeAnimal = (token, id, animal) => apiRequest({
  url: `${companionUrl(id, true)}/upgrade.json`,
  options: options('POST', token, { animal })
});

export const fetchFormulas = (token, id) => apiRequest({
  url: `${characterUrl(id)}/formulas.json`,
  options: options('GET', token)
});

export const addFormula = (token, id, itemId) => apiRequest({
  url: `${characterUrl(id)}/formulas.json`,
  options: options('POST', token, { item_id: itemId })
});

export const removeFormula = (token, id, formulaId) => apiRequest({
  url: `${characterUrl(id)}/formulas/${formulaId}.json`,
  options: options('DELETE', token)
});
