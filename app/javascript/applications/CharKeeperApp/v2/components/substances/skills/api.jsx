import { apiRequest, options } from '../../../helpers';

export const updateCharacterSkillsRequest = async (accessToken, provider, id, payload, onlyHead = false) => {
  return await apiRequest({
    url: `/frontend/${provider}/characters/${id}.json`,
    options: options('PATCH', accessToken, { character: payload, only_head: onlyHead })
  });
};
