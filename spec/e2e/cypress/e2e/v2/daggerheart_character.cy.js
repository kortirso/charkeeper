import {
  addInventoryItem,
  createCharacterAndOpenIt,
  editFirstAttribute,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  rollFrom,
  selectNamedOption,
  selectRandomOption,
  watchFrontendErrors
} from './character_helpers';

describe('Daggerheart character in v2', () => {
  it('creates a character and exercises traits, rolls and inventory', () => {
    const itemName = `DH test item ${Cypress._.random(100000, 999999)}`;
    prepareV2CharacterTest('daggerheart', [
      ['create', 'item', 'daggerheart', { slug: `dh-test-${Date.now()}`, name: { en: itemName }, kind: 'item' }]
    ]);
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
    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();
    editFirstAttribute();
    rollFrom('.character-attribute-check:not(:disabled)');
    addInventoryItem(itemName);
    assertNoErrors();
  });
});
