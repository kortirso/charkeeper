import { createSignal } from 'solid-js';

import { useAppState } from '../../../context';
import { performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

export const createDndUpdate = (props) => {
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();

  const update = async (payload, onSaved) => {
    if (pending()) return;

    const { provider, id } = props.character;
    setPending(true);
    try {
      const result = await updateCharacterAttributesRequest(appState.accessToken, provider, id, payload);
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          if (props.character.id !== id) return;
          props.onReplaceCharacter(result.character);
          onSaved?.(result.character);
        }
      );
    } finally {
      setPending(false);
    }
  };

  return { pending, update };
};
