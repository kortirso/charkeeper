import { createMemo, For, Show } from 'solid-js';

import { Combat, SectionHeading } from '../../../components';
import { DndDamages, DndResources } from '../../../layouts';
import { localize } from '../../../helpers';
import { useDndLocale } from './locale';

const TRANSLATION = {
  en: {
    features: 'Wild shape features'
  },
  ru: {
    features: 'Способности облика'
  },
  es: {
    features: 'Rasgos de la forma salvaje'
  }
};

const Summary = (props) => (
  <>
    <DndResources {...props} />
    <DndDamages {...props} />
  </>
);

export const DndCombat = (props) => {
  const currentLocale = useDndLocale();
  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  return (
    <Show when={props.character.beastform} fallback={<Combat {...props} summary={Summary} config={{ rangeUnit: 'feet' }} />}>
      <section class="combat">
        <Summary {...props} />
        <section class="combat-group">
          <SectionHeading title={i18n().features} />
          <div class="combat-list">
            <For each={props.character.attacks}>
              {(feature) =>
                <article class="combat-attack">
                  <strong>{localize(feature.name, currentLocale())}</strong>
                  <p class="combat-description">{localize(feature.description, currentLocale())}</p>
                </article>
              }
            </For>
          </div>
        </section>
      </section>
    </Show>
  );
};
