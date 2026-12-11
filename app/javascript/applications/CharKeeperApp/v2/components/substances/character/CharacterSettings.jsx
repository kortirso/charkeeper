import { createEffect, createMemo, createSignal, onCleanup, Show } from 'solid-js';

import { Button, CharacterAvatar, Input } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterSettingsRequest } from './api';

const MAX_FILE_SIZE = 1_000_000;

const TRANSLATION = {
  en: {
    avatar: 'Avatar image',
    cancel: 'Cancel',
    fileSize: 'The image must be smaller than 1 MB.',
    name: 'Character name',
    save: 'Save changes',
    saving: 'Saving…',
    updateError: 'Could not update the character.'
  },
  ru: {
    avatar: 'Изображение аватара',
    cancel: 'Отмена',
    fileSize: 'Размер изображения должен быть меньше 1 МБ.',
    name: 'Имя персонажа',
    save: 'Сохранить изменения',
    saving: 'Сохраняем…',
    updateError: 'Не удалось обновить персонажа.'
  },
  es: {
    avatar: 'Imagen del avatar',
    cancel: 'Cancelar',
    fileSize: 'La imagen debe pesar menos de 1 MB.',
    name: 'Nombre del personaje',
    save: 'Guardar cambios',
    saving: 'Guardando…',
    updateError: 'No se pudo actualizar el personaje.'
  }
};

export const CharacterSettings = (props) => {
  const [name, setName] = createSignal('');
  const [selectedFile, setSelectedFile] = createSignal(undefined);
  const [preview, setPreview] = createSignal(undefined);
  const [error, setError] = createSignal(undefined);
  const [saving, setSaving] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const changed = createMemo(() => name().trim() !== props.character.name || selectedFile() !== undefined);

  createEffect(() => setName(props.character.name));

  onCleanup(() => {
    if (preview()) URL.revokeObjectURL(preview());
  });

  const selectAvatar = (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setError(i18n().fileSize);
      event.currentTarget.value = '';
      return;
    }

    if (preview()) URL.revokeObjectURL(preview());
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setError(undefined);
  };

  const save = async () => {
    if (!changed() || name().trim().length === 0 || saving()) return;

    setSaving(true);
    setError(undefined);

    const payload = new FormData();
    if (name().trim() !== props.character.name) payload.append('name', name().trim());
    if (selectedFile()) payload.append('file', selectedFile());

    const result = await updateCharacterSettingsRequest(
      appState.accessToken,
      props.character.provider,
      props.character.id,
      payload
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        setSaving(false);
        props.onSaved(result.character);
      },
      function() { // eslint-disable-line solid/reactivity
        setSaving(false);
        setError(i18n().updateError);
      }
    );
  };

  return (
    <div class="character-settings-form">
      <div class="character-settings-avatar-preview">
        <CharacterAvatar avatar={preview() || props.character.avatar} />
      </div>
      <Input
        accept="image/jpeg,image/png"
        label={i18n().avatar}
        type="file"
        onChange={selectAvatar}
      />
      <Input
        label={i18n().name}
        maxlength="50"
        value={name()}
        onInput={setName}
      />
      {props.children}
      <Show when={error()}>
        <p class="character-settings-error" role="alert">{error()}</p>
      </Show>
      <div class="character-settings-actions">
        <Button variant="secondary" onClick={props.onCancel}>{i18n().cancel}</Button>
        <Button disabled={!changed() || name().trim().length === 0 || saving()} onClick={save}>
          {saving() ? i18n().saving : i18n().save}
        </Button>
      </div>
    </div>
  );
};
