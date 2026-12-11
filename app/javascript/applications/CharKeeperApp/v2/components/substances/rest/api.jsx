import { apiRequest, options } from '../../../helpers';

export const performRestRequest = async (accessToken, provider, characterId, payload) => {
  return await apiRequest({
    url: `/frontend/${provider}/characters/${characterId}/rest.json`,
    options: options('POST', accessToken, payload)
  });
};

export const fetchDaggerheartCraftsRequest = async (accessToken, characterId) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/craft.json`,
    options: options('GET', accessToken)
  });
};

export const createDaggerheartCraftRequest = async (accessToken, characterId, payload) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/craft.json`,
    options: options('POST', accessToken, payload)
  });
};

export const fetchDaggerheartProjectsRequest = async (accessToken, characterId) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/projects.json`,
    options: options('GET', accessToken)
  });
};

export const createDaggerheartProjectRequest = async (accessToken, characterId, payload) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/projects.json`,
    options: options('POST', accessToken, payload)
  });
};

export const updateDaggerheartProjectRequest = async (accessToken, characterId, projectId, payload) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/projects/${projectId}.json`,
    options: options('PATCH', accessToken, payload)
  });
};

export const removeDaggerheartProjectRequest = async (accessToken, characterId, projectId) => {
  return await apiRequest({
    url: `/frontend/daggerheart/characters/${characterId}/projects/${projectId}.json`,
    options: options('DELETE', accessToken)
  });
};
