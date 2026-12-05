import {
  addInventoryItem,
  addPathfinderLoreAndRoll,
  createCharacterAndOpenIt,
  editFirstAttribute,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  rollFrom,
  selectNamedOption,
  selectRandomEmptyOptions,
  selectRandomOption,
  selectRandomOptionIfPresent,
  watchFrontendErrors
} from './character_helpers';

describe('Pathfinder 2 character in v2', () => {
  it('creates a character and exercises attributes, saves, skills, rolls and inventory', () => {
    const itemName = `PF2 test item ${Cypress._.random(100000, 999999)}`;
    prepareV2CharacterTest('pathfinder2', [
      ['create', 'item', 'pathfinder2', { slug: `pf2-test-${Date.now()}`, name: { en: itemName }, kind: 'item' }]
    ]);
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
    openEveryCharacterTab(['General', 'Combat', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();
    editFirstAttribute();
    rollFrom('.character-attribute-check:not(:disabled)');
    rollFrom('.character-stat-grid-three .character-stat-rollable');
    addPathfinderLoreAndRoll('Planar Lore');
    addInventoryItem(itemName);
    assertNoErrors();
  });
});
