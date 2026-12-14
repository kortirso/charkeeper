import { apiRequest, options } from '../../../helpers';

const talentsUrl = (characterId, talentId) => {
  const baseUrl = `/frontend/cosmere/characters/${characterId}/talents`;
  return talentId ? `${baseUrl}/${talentId}.json` : `${baseUrl}.json`;
};

export const fetchCosmereTalentsRequest = async (accessToken, characterId) => apiRequest({
  url: talentsUrl(characterId),
  options: options('GET', accessToken)
});

export const createCosmereTalentRequest = async (accessToken, characterId, featId) => apiRequest({
  url: talentsUrl(characterId),
  options: options('POST', accessToken, { feat_id: featId })
});

export const removeCosmereTalentRequest = async (accessToken, characterId, featId) => apiRequest({
  url: talentsUrl(characterId, featId),
  options: options('DELETE', accessToken)
});
