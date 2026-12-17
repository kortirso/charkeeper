import { apiRequest, options } from '../../../helpers';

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
