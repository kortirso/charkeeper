import { apiRequest, formDataOptions, options } from '../../../helpers';

export const fetchBeastformsRequest = async (accessToken) => apiRequest({
  url: '/frontend/daggerheart/config/beastforms.json',
  options: options('GET', accessToken)
});

export const updateDaggerheartFormRequest = async (accessToken, characterId, payload, onlyHead = false) => apiRequest({
  url: `/frontend/daggerheart/characters/${characterId}.json`,
  options: options('PATCH', accessToken, { character: payload, only_head: onlyHead })
});

const companionUrl = (characterId) => `/frontend/daggerheart/characters/${characterId}/companions.json`;

export const fetchDaggerheartCompanionRequest = async (accessToken, characterId) => apiRequest({
  url: companionUrl(characterId),
  options: options('GET', accessToken)
});

export const createDaggerheartCompanionRequest = async (accessToken, characterId, payload) => apiRequest({
  url: companionUrl(characterId),
  options: options('POST', accessToken, { companion: payload })
});

export const updateDaggerheartCompanionRequest = async (accessToken, characterId, payload, asFormData = false) => apiRequest({
  url: companionUrl(characterId),
  options: asFormData
    ? formDataOptions('PATCH', accessToken, payload)
    : options('PATCH', accessToken, { companion: payload })
});
