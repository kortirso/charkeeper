import { apiRequest, options } from '../../../helpers';

const characterCardsUrl = (characterId, cardId) => {
  const baseUrl = `/frontend/daggerheart/characters/${characterId}/spells`;
  return cardId ? `${baseUrl}/${cardId}.json` : `${baseUrl}.json`;
};

export const fetchDaggerheartDomainCardsRequest = async (accessToken, level) => apiRequest({
  url: `/frontend/daggerheart/spells.json?max_level=${level}`,
  options: options('GET', accessToken)
});

export const fetchCharacterDomainCardsRequest = async (accessToken, characterId) => apiRequest({
  url: characterCardsUrl(characterId),
  options: options('GET', accessToken)
});

export const addCharacterDomainCardRequest = async (accessToken, characterId, cardId) => apiRequest({
  url: characterCardsUrl(characterId),
  options: options('POST', accessToken, { spell_id: cardId })
});

export const updateCharacterDomainCardRequest = async (accessToken, characterId, cardId, payload) => apiRequest({
  url: characterCardsUrl(characterId, cardId),
  options: options('PATCH', accessToken, { character_spell: payload })
});

export const removeCharacterDomainCardRequest = async (accessToken, characterId, cardId) => apiRequest({
  url: characterCardsUrl(characterId, cardId),
  options: options('DELETE', accessToken)
});
