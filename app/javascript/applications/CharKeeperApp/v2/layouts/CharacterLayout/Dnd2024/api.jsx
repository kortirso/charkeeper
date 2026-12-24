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

export const fetchSpellDescription = (token, id) => apiRequest({
  url: `/frontend/dnd2024/spells/${id}.json`,
  options: options('GET', token)
});
