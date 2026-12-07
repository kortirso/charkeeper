import {
  openEveryCharacterTab,
  prepareV2FactoryCharacterTest,
  rollFrom,
  watchFrontendErrors
} from './character_helpers';

const systems = [
  { provider: 'dnd5', title: 'D&D 5', factory: 'character' },
  { provider: 'dnd2024', title: 'D&D 2024', factory: 'dnd2024_character' },
  { provider: 'nimble', title: 'Nimble', factory: 'nimble_character' }
];

describe('Factory-created characters in v2', () => {
  systems.forEach(({ provider, title, factory }) => {
    it(`opens ${title} and exercises attribute and skill rolls`, () => {
      const characterName = `${title} ${Cypress._.random(100000, 999999)}`;
      prepareV2FactoryCharacterTest(provider, characterName, { factory });
      const assertNoErrors = watchFrontendErrors();

      openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
      cy.contains('.character-tab', /^General$/).click();
      rollFrom('.character-attribute-check:not(:disabled)');
      rollFrom('.character-skill-roll:not(:disabled)');

      if (provider === 'nimble') {
        cy.get('.character-skill-ability').each(($ability) => {
          expect($ability.text()).to.match(/^(STR|DEX|INT|WIL)$/);
        });
      }
      assertNoErrors();
    });
  });

  it('opens Cosmere and adds and removes a custom skill', () => {
    const characterName = `Cosmere ${Cypress._.random(100000, 999999)}`;
    const skillName = `Custom skill ${Cypress._.random(100000, 999999)}`;
    prepareV2FactoryCharacterTest('cosmere', characterName, { factory: 'character', traits: ['cosmere'] });
    const assertNoErrors = watchFrontendErrors();

    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();
    rollFrom('.character-attribute-check:not(:disabled)');
    rollFrom('.character-skill-roll:not(:disabled)');

    cy.intercept('PATCH', '/frontend/cosmere/characters/*.json*').as('updateSkills');
    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.get('.character-skill-add input').type(skillName);
      cy.get('.character-skill-add button[role="combobox"]').click();
    });
    cy.get('[role="listbox"] [role="option"]').first().click();
    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-skill-add button', /^Add skill$/).click();
      cy.contains('.character-stat-heading button', /^Save$/).click();
    });
    cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
    cy.contains('.character-skill', skillName).scrollIntoView().should('be.visible').within(() => {
      cy.get('.character-skill-rank[aria-label="Rank: 0"] svg').should('exist');
    });

    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.get('.character-skill input')
        .filter((_, input) => input.value === skillName)
        .closest('.character-skill')
        .within(() => cy.contains('button', /^Remove$/).click());
      cy.contains('.character-stat-heading button', /^Save$/).click();
    });
    cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
    cy.contains('.character-skill', skillName).should('not.exist');
    assertNoErrors();
  });
});
