import { prepareV2FactoryCharacterTest } from './character_helpers';

describe('Character list actions in v2', () => {
  it('offers the PDF in a new tab and deletes only after confirmation', () => {
    const name = 'Test adventurer';
    prepareV2FactoryCharacterTest('dnd5', name);
    cy.viewport(1440, 900);
    cy.visit('/dashboard');
    cy.intercept('DELETE', '/frontend/characters/*.json*').as('deleteCharacter');

    cy.contains('.collection-item', name).find('a, .character-list-delete').should('not.exist');
    cy.contains('.collection-item', name).find('.character-actions-trigger').click();
    cy.contains('.collection-item', name).find('a').should('have.attr', 'target', '_blank');
    cy.contains('.collection-item', name).find('a').invoke('attr', 'href')
      .should('match', /^\/en\/characters\/[\da-f-]+\.pdf\?inline=1$/);

    cy.contains('.collection-item', name).find('.character-list-delete').click();
    cy.get('[role="dialog"]').should('contain.text', name);
    cy.contains('[role="dialog"] button', /^Cancel$/).click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('.character-actions-dropdown').should('not.exist');
    cy.get('.character-actions-trigger').should('have.focus');
    cy.get('@deleteCharacter.all').should('have.length', 0);

    cy.contains('.collection-item', name).find('.character-actions-trigger').click();
    cy.contains('.collection-item', name).find('.character-list-delete').click();
    cy.contains('[role="dialog"] button', /^Delete$/).click();
    cy.wait('@deleteCharacter').its('response.statusCode').should('eq', 200);
    cy.get('[role="dialog"]').should('not.exist');
    cy.get('.collection-empty-state').should('be.visible');
    cy.reload();
    cy.get('.collection-item').should('not.exist');
    cy.get('.collection-empty-state').should('be.visible');
  });

  it('shows only delete for Nimble and dismisses the menu on mobile', () => {
    prepareV2FactoryCharacterTest('nimble', 'Nimble hero', { factory: 'nimble_character' });
    cy.viewport(375, 812);
    cy.visit('/dashboard');
    cy.contains('.collection-item', 'Nimble hero').find('.character-actions-trigger').click();
    cy.get('.character-actions-dropdown').find('a').should('not.exist');
    cy.get('.character-list-delete').should('be.visible').focus().type('{esc}');
    cy.get('.character-actions-trigger').should('have.attr', 'aria-expanded', 'false');
    cy.get('.character-actions-trigger').click();
    cy.get('.character-actions-dropdown').should('be.visible');
    cy.get('#content-header').click();
    cy.get('.character-actions-dropdown').should('not.exist');
  });
});
