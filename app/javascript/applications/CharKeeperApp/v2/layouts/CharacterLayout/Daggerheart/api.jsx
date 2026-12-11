import { apiRequest, options } from '../../../helpers';

export const fetchBeastformsRequest = async (accessToken) => apiRequest({
  url: '/frontend/daggerheart/config/beastforms.json',
  options: options('GET', accessToken)
});

export const updateDaggerheartFormRequest = async (accessToken, characterId, payload, onlyHead = false) => apiRequest({
  url: `/frontend/daggerheart/characters/${characterId}.json`,
  options: options('PATCH', accessToken, { character: payload, only_head: onlyHead })
});
