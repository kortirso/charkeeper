import { apiRequest, options } from '../../../helpers';

const notesUrl = (type, noteableId, noteId) => {
  const baseUrl = `/frontend/${type}/${noteableId}/notes`;
  return noteId ? `${baseUrl}/${noteId}.json` : `${baseUrl}.json`;
};

export const fetchNotesRequest = async (accessToken, type, noteableId) => apiRequest({
  url: notesUrl(type, noteableId),
  options: options('GET', accessToken)
});

export const createNoteRequest = async (accessToken, type, noteableId, payload) => apiRequest({
  url: notesUrl(type, noteableId),
  options: options('POST', accessToken, { note: payload })
});

export const updateNoteRequest = async (accessToken, type, noteableId, noteId, payload) => apiRequest({
  url: notesUrl(type, noteableId, noteId),
  options: options('PATCH', accessToken, { note: payload })
});

export const removeNoteRequest = async (accessToken, type, noteableId, noteId) => apiRequest({
  url: notesUrl(type, noteableId, noteId),
  options: options('DELETE', accessToken)
});
