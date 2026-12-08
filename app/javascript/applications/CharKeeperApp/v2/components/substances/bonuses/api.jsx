import { apiRequest, options } from '../../../helpers';

const bonusUrl = (provider, characterId, bonusId) => {
  const baseUrl = `/frontend/${provider}/characters/${characterId}/bonuses`;
  return bonusId ? `${baseUrl}/${bonusId}.json` : `${baseUrl}.json`;
};

export const fetchBonusesRequest = async (accessToken, provider, characterId) => apiRequest({
  url: bonusUrl(provider, characterId),
  options: options('GET', accessToken)
});

export const createBonusRequest = async (accessToken, provider, characterId, payload) => apiRequest({
  url: bonusUrl(provider, characterId),
  options: options('POST', accessToken, { bonus: payload })
});

export const updateBonusRequest = async (accessToken, provider, characterId, bonusId, payload) => apiRequest({
  url: bonusUrl(provider, characterId, bonusId),
  options: options('PATCH', accessToken, { bonus: payload })
});

export const removeBonusRequest = async (accessToken, provider, characterId, bonusId) => apiRequest({
  url: bonusUrl(provider, characterId, bonusId),
  options: options('DELETE', accessToken)
});
