import { prepareV2FactoryCharacterTest } from './character_helpers';

describe('Character list actions in v2', () => {
  it('offers the PDF in a new tab and deletes only after confirmation', () => {
    const name = 'Test adventurer';
    prepareV2FactoryCharacterTest('dnd5', name);
    cy.visit('/dashboard');
    cy.intercept('DELETE', '/frontend/characters/*.json*').as('deleteCharacter');

    cy.contains('.collection-item', name).find('a').should('have.attr', 'target', '_blank');
    cy.contains('.collection-item', name).find('a').invoke('attr', 'href')
      .should('match', /^\/en\/characters\/[\da-f-]+\.pdf\?inline=1$/);

    cy.contains('.collection-item', name).find('.character-list-delete').click();
    cy.get('[role="dialog"]').should('contain.text', name);
    cy.contains('[role="dialog"] button', /^Cancel$/).click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('@deleteCharacter.all').should('have.length', 0);

    cy.contains('.collection-item', name).find('.character-list-delete').click();
    cy.contains('[role="dialog"] button', /^Delete$/).click();
    cy.wait('@deleteCharacter').its('response.statusCode').should('eq', 200);
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('.collection-empty-state').should('be.visible');
    cy.reload();
    cy.get('.collection-item').should('not.exist');
    cy.get('.collection-empty-state').should('be.visible');
  });

  it('omits the PDF action for systems without a template', () => {
    prepareV2FactoryCharacterTest('nimble', 'Nimble hero', { factory: 'nimble_character' });
    cy.visit('/dashboard');
    cy.contains('.collection-item', 'Nimble hero').find('a').should('not.exist');
  });
});
