import { apiRequest, options } from '../../../helpers';

export const createCharacterRollRequest = async (accessToken, characterId, command) => {
  return await apiRequest({
    url: `/frontend/bots/characters/${characterId}.json`,
    options: options('POST', accessToken, { values: [command] })
  });
}
