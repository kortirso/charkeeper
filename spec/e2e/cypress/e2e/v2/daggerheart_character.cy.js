import {
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  selectNamedOption,
  selectRandomOption,
  watchFrontendErrors
} from './character_helpers';

describe('Daggerheart character in v2', () => {
  it('creates a character with random options and opens every tab without errors', () => {
    prepareV2CharacterTest('daggerheart');
    const assertNoErrors = watchFrontendErrors();
    const characterName = `DH ${Cypress._.random(100000, 999999)}`;

    selectNamedOption('Game system', 'Daggerheart');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(characterName);
    });
    selectRandomOption('Ancestry');
    selectRandomOption('Community');
    selectRandomOption('Class');
    selectRandomOption('Subclass');

    createCharacterAndOpenIt(characterName);
    openEveryCharacterTab(['General', 'Combat', 'Traits', 'Domains', 'Equipment', 'Notes']);
    assertNoErrors();
  });
});
