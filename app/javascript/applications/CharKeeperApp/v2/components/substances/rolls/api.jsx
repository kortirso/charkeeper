import { apiRequest, options } from '../../../helpers';

export const createCharacterRollsRequest = async (accessToken, characterId, commands) => {
  return await apiRequest({
    url: `/frontend/bots/characters/${characterId}.json`,
    options: options('POST', accessToken, { values: commands })
  });
}

export const createCharacterRollRequest = async (accessToken, characterId, command) => {
  return await createCharacterRollsRequest(accessToken, characterId, [command]);
}

export const createRollRequest = async (accessToken, characterId, command) => {
  if (characterId) return await createCharacterRollRequest(accessToken, characterId, command);

  return await apiRequest({
    url: '/frontend/bots.json',
    options: options('POST', accessToken, { values: [command] })
  });
}
