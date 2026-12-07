import {
  openEveryCharacterTab,
  prepareV2Dc20CharacterTest,
  watchFrontendErrors
} from './character_helpers';

describe('DC20 character skills in v2', () => {
  it('keeps editing after point conversion and limits ranks by level and mastery', () => {
    const characterName = `DC20 ${Cypress._.random(100000, 999999)}`;
    const languageName = `Language ${Cypress._.random(100000, 999999)}`;
    const tradeName = `Trade ${Cypress._.random(100000, 999999)}`;
    prepareV2Dc20CharacterTest(characterName);
    const assertNoErrors = watchFrontendErrors();

    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();

    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.get('.character-skill-group').first().find('.character-skill').first().within(() => {
        cy.get('.character-skill-rank-controls > button').last().click();
        cy.get('.character-skill-rank-controls > button').last().should('be.disabled');
        cy.get('.character-skill-rank-controls > strong').should('have.text', '1');
        cy.get('input[type="checkbox"]').check();
        cy.get('.character-skill-rank-controls > button').last().should('not.be.disabled').click();
        cy.get('.character-skill-rank-controls > button').last().should('be.disabled');
        cy.get('.character-skill-rank-controls > strong').should('have.text', '2');
      });
    });

    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('convertSkillPoint');
    cy.contains('.character-skill-converter button', /^Convert to 2 trade points$/).click();
    cy.wait('@convertSkillPoint').its('response.statusCode').should('equal', 200);

    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Save$/).should('exist');
      cy.contains('.character-skill-converter strong', /^Skill points: 0$/).should('be.visible');
      cy.contains('.character-skill-converter strong', /^Trade points: 3$/).should('be.visible');
      cy.get('.character-skill-add').eq(0).find('input').type(tradeName);
      cy.get('.character-skill-add').eq(0).contains('button', /^Add$/).click();
      cy.get('.character-skill-add').eq(1).find('input').type(languageName);
      cy.get('.character-skill-add').eq(1).contains('button', /^Add$/).click();
      cy.contains('.character-stat-heading button', /^Save$/).click();
    });
    cy.wait('@convertSkillPoint').its('response.statusCode').should('equal', 200);
    cy.get('.character-skill-group').first().find('.character-skill').first().within(() => {
      cy.get('.character-skill-rank[aria-label="Rank: 2"] svg').should('exist');
    });
    cy.contains('.character-skill', tradeName).should('exist');
    cy.contains('.character-skill', languageName).should('exist');

    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.contains('.character-skill', tradeName).within(() => cy.contains('button', /^Remove$/).click());
      cy.contains('.character-skill', languageName).within(() => cy.contains('button', /^Remove$/).click());
      cy.contains('.character-stat-heading button', /^Save$/).click();
    });
    cy.wait('@convertSkillPoint').its('response.statusCode').should('equal', 200);
    cy.contains('.character-skill', tradeName).should('not.exist');
    cy.contains('.character-skill', languageName).should('not.exist');
    assertNoErrors();
  });

  it('keeps the absolute skill rank maximum at 5 with mastery', () => {
    const characterName = `DC20 maximum ${Cypress._.random(100000, 999999)}`;
    prepareV2Dc20CharacterTest(characterName, { level: 20 });
    const assertNoErrors = watchFrontendErrors();

    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
    cy.contains('.character-tab', /^General$/).click();

    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.get('.character-skill-group').first().find('.character-skill').first().within(() => {
        cy.get('input[type="checkbox"]').check();
        Cypress._.times(5, () => {
          cy.get('.character-skill-rank-controls > button').last().click();
        });
        cy.get('.character-skill-rank-controls > strong').should('have.text', '5');
        cy.get('.character-skill-rank-controls > button').last().should('be.disabled');
      });
    });
    assertNoErrors();
  });
});
