import {
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  selectNamedOption,
  selectRandomEmptyOptions,
  selectRandomOption,
  selectRandomOptionIfPresent,
  watchFrontendErrors
} from './character_helpers';

describe('Pathfinder 2 character in v2', () => {
  it('creates a character with random options and opens every tab without errors', () => {
    prepareV2CharacterTest('pathfinder2');
    const assertNoErrors = watchFrontendErrors();
    const characterName = `PF2 ${Cypress._.random(100000, 999999)}`;

    selectNamedOption('Game system', 'Pathfinder 2');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(characterName);
    });
    selectRandomOption('Ancestry');
    selectRandomOptionIfPresent('Heritage');
    selectRandomOption('Background');
    selectRandomOption('Class');
    selectRandomEmptyOptions();

    createCharacterAndOpenIt(characterName);
    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Spells', 'Equipment', 'Notes']);
    assertNoErrors();
  });
});
