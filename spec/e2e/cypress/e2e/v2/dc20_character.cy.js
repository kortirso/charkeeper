import {
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  selectNamedOption,
  prepareV2Dc20CharacterTest,
  watchFrontendErrors
} from './character_helpers';

describe('DC20 character skills in v2', () => {
  it('builds a Finborn druid and switches to a saved wild form', () => {
    const name = 'Finborn druid';
    prepareV2CharacterTest('dc20', [], `
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      Dc20::Feat.create!(slug: 'wild_form', origin: 'class', origin_value: 'druid', kind: 'static',
        title: { en: 'Wild Form' }, conditions: { level: 1 })
    `);
    const assertNoErrors = watchFrontendErrors();
    selectNamedOption('Game system', 'DC20 0.11');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type(name));
    selectNamedOption('Class', 'Druid');
    cy.contains('.checkbox-label', /^Use a standard ancestry$/).click();
    cy.contains('summary', 'Finborn').click().parent().within(() => {
      cy.contains('.checkbox', 'Multi-Attack').find('input').should('be.disabled');
      cy.contains('.checkbox-label', /^Natural Weapons /).click();
      cy.contains('.checkbox-label', /^Multi-Attack /).click();
      cy.contains('.checkbox-label', /^Ink Spray /).click();
    });
    cy.contains('Ancestry points: 0').should('exist');
    createCharacterAndOpenIt(name);
    cy.contains('.character-identity', 'Finborn').should('exist');
    cy.contains('.character-tab', /^Wild Forms$/).click();
    cy.contains('button', 'Add wild form').click();
    cy.contains('label', /^Form name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type('Otter'));
    cy.contains('summary', 'Wild form traits').click();
    cy.get('button[aria-label="Increase Healthy"]').click();
    cy.contains('Trait points left: 1 · HP: 4').should('exist');
    cy.get('.wild-forms button[type="submit"]').click();
    cy.contains('.wild-forms', 'Otter').should('exist');
    selectNamedOption('Current form', 'Otter · 4/4 HP · 1 MP');
    cy.contains('.wild-forms', 'Otter · 4/4 HP · 0 MP').should('exist');
    assertNoErrors();
  });

  it('gives a rogue two skill ranks without charging for mastery', () => {
    const name = 'Rogue skills';
    prepareV2CharacterTest('dc20', [], `
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    selectNamedOption('Game system', 'DC20 0.11');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type(name));
    selectNamedOption('Class', 'Rogue');
    selectNamedOption('Ancestry', 'Human');
    createCharacterAndOpenIt(name);
    cy.contains('.character-tab', /^General$/).click();
    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('saveRanks');
    cy.get('.character-skills-section').within(() => {
      cy.contains('.character-stat-heading button', /^Edit$/).click();
      cy.get('.character-skill-group').first().find('.character-skill').first().within(() => {
        cy.get('input[type="checkbox"]').should('be.checked').and('be.disabled');
        Cypress._.times(2, () => cy.get('.character-skill-rank-controls > button').last().click());
        cy.get('.character-skill-rank-controls > button').last().should('be.disabled');
        cy.get('.character-skill-rank-controls > strong').should('have.text', '2');
      });
      cy.get('.character-skill-group').eq(1).find('input[type="checkbox"]').first().should('not.be.checked');
      cy.contains('.character-stat-heading button', /^Save$/).click();
    });
    cy.wait('@saveRanks').then(({ response }) => {
      expect(response.statusCode).to.equal(200);
      expect(response.body.character.skill_points).to.equal(7);
      expect(response.body.character.skill_expertise_points).to.equal(0);
    });
    assertNoErrors();
  });

  it('shows Enchantment and schools with matching bard tags without a school selection step', () => {
    prepareV2Dc20CharacterTest('Bard spells', { main_class: 'bard', spell_filter: { schools: ['divination'] } });
    const assertNoErrors = watchFrontendErrors();
    cy.intercept('GET', '/frontend/dc20/spells.json*', {
      spells: [
        { id: '1', title: 'Charm', school: 'enchantment', origin_value: ['arcane'] },
        { id: '2', title: 'Heal', school: 'invocation', origin_value: ['divine'], base_origin_values: ['healing'] },
        { id: '3', title: 'Sight', school: 'divination', origin_value: ['arcane'] }
      ]
    });
    cy.contains('.character-tab', /^Spells$/).click();
    cy.contains('button', 'Choose spells').click();
    cy.contains('.domain-filter', 'Enchantment').should('have.class', 'available');
    cy.contains('.domain-filter', 'Invocation').should('have.class', 'available');
    cy.contains('.domain-filter', 'Divination').should('not.have.class', 'available');
    assertNoErrors();
  });

  it('keeps a legacy sorcerer subclass until the player confirms its replacement', () => {
    prepareV2Dc20CharacterTest('Legacy sorcerer', { main_class: 'sorcerer', level: 7, subclass: 'draconic' });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('.leveling-summary', 'Draconic').should('be.visible');
    cy.contains('Choose a new subclass').should('exist');
    selectNamedOption('Subclass', 'Chaos');
    cy.contains('.leveling-summary', 'Draconic').should('exist');
    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('saveSubclass');
    cy.contains('button', 'Save subclass').click();
    cy.wait('@saveSubclass').then(({ response }) => {
      expect(response.statusCode).to.equal(200);
      const sheet = response.body.character;
      expect(sheet.subclass).to.equal('chaos');
      expect(sheet.spell_filter.tags).to.deep.equal(['chaos']);
      expect(sheet.features.map((feat) => feat.slug)).to.include.members(['surge_of_chaos', 'expert_chaos']);
    });
    cy.contains('button', 'Save subclass').should('not.exist');
    cy.contains('.leveling-summary', 'Chaos').should('exist');
    assertNoErrors();
  });

  it('shows only current conditions and counts only listed maneuvers on an older sheet', () => {
    prepareV2Dc20CharacterTest('DC20 legacy', {
      main_class: 'barbarian',
      conditions_v2: { invisible: 1, bleeding: 2 },
      maneuvers: ['old_maneuver', 'feint']
    });
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^General$/).click();
    cy.get('.conditions-list').should('contain.text', 'Bleeding').and('not.contain.text', 'invisible');

    cy.intercept('GET', '/frontend/dc20/maneuvers.json*', {
      maneuvers: [{ slug: 'feint', origin_value: 'attack', title: 'Feint', description: '' }]
    });
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('summary', 'Maneuvers').should('contain.text', 'Remaining · 1');
    assertNoErrors();
  });

  it('allocates Save Points without exceeding Charisma or the per-save cap', () => {
    prepareV2Dc20CharacterTest('DC20 saves');
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^General$/).click();
    cy.get('.character-skill-group').first().find('.character-skill').should('have.length', 9);
    cy.contains('Save points left: 3').should('exist');
    cy.contains('.character-stat-heading h2', /^Save$/).closest('.character-stat-section').within(() => {
      cy.contains('button', /^Edit$/).click();
      Cypress._.times(3, () => cy.get('button[aria-label="Increase: Agility"]').click());
      cy.get('button[aria-label^="Increase:"]').should('be.disabled');
      cy.contains('Save points left: 0').scrollIntoView({ offset: { top: -150, left: 0 } }).should('be.visible');
      cy.contains('button', /^Save$/).click();
    });
    cy.contains('.character-stat-section', 'Save points left: 0')
      .contains('.character-attribute-check', 'Agility').should('contain.text', '+5');
    cy.contains('.character-stat-section', 'Attributes').within(() => {
      cy.contains('button', /^Edit$/).click();
      cy.get('button[aria-label="Decrease: Charisma"]').should('be.disabled');
    });
    assertNoErrors();
  });

  it('applies limited resistance only to eligible hits', () => {
    prepareV2Dc20CharacterTest('DC20 resistance', { resistances: [['fire', 'limited']] });
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('.disclosure-card-toggle', 'Damage calculator').click();
    cy.get('.damage-effects-panel').within(() => {
      cy.get('input[type="number"]').type('5');
      cy.get('[role="combobox"]').click();
      cy.contains('[role="option"]', /^Fire$/).click();
      cy.get('.dc20-damage-result strong').should('have.text', '5');
      cy.get('input[type="checkbox"]').check();
      cy.get('.dc20-damage-result strong').should('have.text', '3');
      cy.get('input[type="number"]').clear().type('1');
      cy.get('.dc20-damage-result strong').should('have.text', '0');
    });
    assertNoErrors();
  });

  it('keeps editing after point conversion and limits ranks by level and mastery', () => {
    const characterName = `DC20 ${Cypress._.random(100000, 999999)}`;
    const languageName = `Language ${Cypress._.random(100000, 999999)}`;
    const tradeName = `Trade ${Cypress._.random(100000, 999999)}`;
    prepareV2Dc20CharacterTest(characterName, { language_levels: { common: 2 } });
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
      cy.contains('.character-skill', 'Common').find('.character-skill-rank-controls').should('not.exist');
      cy.get('.character-skill-add').eq(0).find('input').type(tradeName);
      cy.get('.character-skill-add').eq(0).contains('button', /^Add$/).click();
      cy.get('.character-skill-name').filter(`:contains("${tradeName}")`).should('have.length', 1);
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
