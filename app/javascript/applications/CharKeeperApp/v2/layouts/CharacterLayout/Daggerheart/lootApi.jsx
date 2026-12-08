import { apiRequest, options } from '../../../helpers';

export const fetchLootTablesRequest = async (accessToken) => apiRequest({
  url: '/frontend/daggerheart/loot_tables.json',
  options: options('GET', accessToken)
});

export const rollLootTableRequest = async (accessToken, lootTableId, payload) => apiRequest({
  url: `/frontend/daggerheart/loot_tables/${lootTableId}/roll.json`,
  options: options('POST', accessToken, { options: payload })
});

export const addLootItemRequest = async (accessToken, characterId, token) => apiRequest({
  url: `/frontend/daggerheart/characters/${characterId}/loot_items.json`,
  options: options('POST', accessToken, { token })
});
