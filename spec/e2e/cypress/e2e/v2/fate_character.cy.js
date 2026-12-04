import {
  addFateSkillAndStunt,
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  selectNamedOption,
  watchFrontendErrors
} from './character_helpers';

describe('Fate character in v2', () => {
  it('creates a character and exercises a custom skill, stunt and rolls', () => {
    prepareV2CharacterTest('fate');
    const assertNoErrors = watchFrontendErrors();
    const characterName = `Fate ${Cypress._.random(100000, 999999)}`;

    selectNamedOption('Game system', 'Fate');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(characterName);
    });

    createCharacterAndOpenIt(characterName);
    openEveryCharacterTab(['General', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();
    addFateSkillAndStunt('Investigation', 'Always Prepared', 'Gain +2 when carefully researching clues.');
    assertNoErrors();
  });
});
