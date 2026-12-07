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
    const featName = `Custom feat ${Cypress._.random(100000, 999999)}`;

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
    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);

    cy.contains('.character-tab', /^Feats$/).click();
    cy.intercept('POST', '/frontend/pathfinder2/characters/*/feats.json*').as('createAbility');
    cy.contains('.feats-add', /^\+ Add feat$/).click();
    cy.get('.feat-form').within(() => {
      cy.contains('label', /^Title$/).invoke('attr', 'for').then((inputId) => cy.get(`[id="${inputId}"]`).type(featName));
      cy.contains('label', /^Description$/).invoke('attr', 'for').then((inputId) => cy.get(`[id="${inputId}"]`).type('Custom **description**'));
      cy.contains('button', /^Save$/).click();
    });
    cy.wait('@createAbility').its('response.statusCode').should('equal', 201);
    cy.contains('.feat-card', featName).should('be.visible').click();
    cy.contains('.feat-card', featName).find('strong').contains('description').should('be.visible');

    cy.contains('.character-tab', /^General$/).click();

    const updatedName = `${characterName} updated`;
    cy.intercept('PATCH', '/frontend/pathfinder2/characters/*.json*').as('updateCharacterSettings');
    cy.get('button[aria-label="Character settings"]').click();
    cy.get('[role="dialog"][aria-label="Character settings"]').within(() => {
      cy.contains('label', /^Avatar image$/).invoke('attr', 'for').then((inputId) => {
        cy.get(`[id="${inputId}"]`).selectFile('../../app/assets/images/icon.png');
      });
      cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
        cy.get(`[id="${inputId}"]`).clear().type(updatedName);
      });
      cy.contains('button', /^Save changes$/).click();
    });
    cy.wait('@updateCharacterSettings').its('response.statusCode').should('equal', 200);
    cy.get('[role="dialog"][aria-label="Character settings"]').should('not.exist');
    cy.contains('.character-identity h1', new RegExp(`^${Cypress._.escapeRegExp(updatedName)}$`)).should('be.visible');
    cy.get('.character-identity .character-avatar img').should('be.visible');

    editFirstAttribute();
    rollFrom('.character-attribute-check:not(:disabled)');
    rollFrom('.character-stat-grid-three .character-stat-rollable');
    addPathfinderLoreAndRoll('Planar Lore');
    addInventoryItem(itemName);
    assertNoErrors();
  });
});
