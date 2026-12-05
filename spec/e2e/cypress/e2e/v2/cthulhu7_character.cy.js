import {
  addCthulhuSkillAndRoll,
  createCharacterAndOpenIt,
  editAttributeInputs,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  rollFrom,
  selectNamedOption,
  watchFrontendErrors
} from './character_helpers';

describe('Call of Cthulhu 7 character in v2', () => {
  it('creates a character and exercises characteristics, skills and rolls', () => {
    prepareV2CharacterTest('cthulhu7');
    const assertNoErrors = watchFrontendErrors();
    const characterName = `CoC ${Cypress._.random(100000, 999999)}`;

    selectNamedOption('Game system', 'Call of Cthulhu 7');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(characterName);
    });

    createCharacterAndOpenIt(characterName);
    openEveryCharacterTab(['General', 'Combat', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();
    editAttributeInputs([40, 50, 50, 50, 60, 60, 70, 80]);
    rollFrom('.character-attribute-check:not(:disabled)');
    addCthulhuSkillAndRoll('Mythos Research', 42);
    assertNoErrors();
  });
});
