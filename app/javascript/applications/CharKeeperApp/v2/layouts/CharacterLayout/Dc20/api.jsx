import { apiRequest, options } from '../../../helpers';

const request = (token, method, path, payload, query = '') => apiRequest({
  url: `/frontend/dc20/${path}.json${query}`,
  options: options(method, token, payload)
});

export const fetchSpells = (token) => request(token, 'GET', 'spells');
export const fetchCharacterSpells = (token, id) => request(token, 'GET', `characters/${id}/spells`);
export const learnSpell = (token, id, spellId) => request(token, 'POST', `characters/${id}/spells`, { spell_id: spellId });
export const forgetSpell = (token, id, spellId) => request(token, 'DELETE', `characters/${id}/spells/${spellId}`);

export const fetchWildTraits = (token) => request(token, 'GET', 'wild_forms');
export const fetchWildForms = (token, id) => request(token, 'GET', `characters/${id}/wild_forms`);
export const createWildForm = (token, id, form) => request(token, 'POST', `characters/${id}/wild_forms`, { wild_form: form });
export const updateWildForm = (token, id, formId, form) => request(token, 'PATCH', `characters/${id}/wild_forms/${formId}`, { wild_form: form });
export const deleteWildForm = (token, id, formId) => request(token, 'DELETE', `characters/${id}/wild_forms/${formId}`);

export const fetchAncestries = (token) => request(token, 'GET', 'ancestries');
export const fetchCharacterAncestries = (token, id) => request(token, 'GET', `characters/${id}/ancestries`);
export const fetchManeuvers = (token) => request(token, 'GET', 'maneuvers');
export const fetchTalents = (token, id) => request(token, 'GET', `characters/${id}/talents`);
export const fetchMulticlassFeatures = (token, id) => request(token, 'GET', `characters/${id}/talents/features`, undefined, '?multiclass_level=1');
export const learnTalent = (token, id, payload) => request(token, 'POST', `characters/${id}/talents`, payload);
