import { createMemo, Show } from 'solid-js';

import { Button } from '../atoms';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save'
  },
  ru: {
    edit: 'Изменить',
    cancel: 'Отмена',
    save: 'Сохранить'
  },
  es: {
    edit: 'Editar',
    cancel: 'Cancelar',
    save: 'Guardar'
  }
};

export const SectionEditActions = (props) => {
  const [locale] = useAppLocale();
  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  return (
    <Show
      when={props.editing}
      fallback={<Button size="small" variant="ghost" onClick={props.onEdit}>{i18n().edit}</Button>}
    >
      <div class="character-stat-edit-actions">
        <Button size="small" variant="ghost" disabled={props.pending} onClick={props.onCancel}>{i18n().cancel}</Button>
        <Button size="small" disabled={props.pending || props.saveDisabled} onClick={props.onSave}>{i18n().save}</Button>
      </div>
    </Show>
  );
};
