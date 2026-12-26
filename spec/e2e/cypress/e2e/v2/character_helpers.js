const exactText = (value) => new RegExp(`^${Cypress._.escapeRegExp(value)}$`);

const selectOption = (label, optional = false) => {
  cy.get('body').then(($body) => {
    const labelElement = [...$body.find('label')]
      .find((element) => element.textContent.trim() === label);

    if (!labelElement) {
      if (optional) return;

      throw new Error(`Select with label "${label}" was not found`);
    }

    const selectId = labelElement.getAttribute('for');
    cy.get(`[id="${selectId}"]`).click();
    cy.get('[role="listbox"]:visible [role="option"]')
      .should(($options) => {
        expect($options.length, `options for "${label}"`).to.be.greaterThan(0);
      })
      .then(($options) => {
        const index = Cypress._.random(0, $options.length - 1);
        cy.wrap($options.eq(index)).click();
      });
  });
};

export const selectRandomOption = (label) => selectOption(label);

export const selectRandomOptionIfPresent = (label) => selectOption(label, true);

export const selectNamedOption = (label, optionName) => {
  cy.contains('label', exactText(label)).invoke('attr', 'for').then((selectId) => {
    cy.get(`[id="${selectId}"]`).click();
    cy.contains('[role="listbox"] [role="option"]', exactText(optionName)).click();
  });
};

export const selectRandomEmptyOptions = () => {
  cy.get('[role="dialog"]').then(($dialog) => {
    const emptySelect = [...$dialog.find('button[role="combobox"]')]
      .find((element) => element.textContent.trim() === '—');

    if (!emptySelect) return;

    cy.wrap(emptySelect).click();
    cy.get('[role="listbox"]:visible [role="option"]')
      .should(($options) => {
        expect($options.length, 'options for the remaining required select').to.be.greaterThan(0);
      })
      .then(($options) => {
        const index = Cypress._.random(0, $options.length - 1);
        cy.wrap($options.eq(index)).click();
      });
    selectRandomEmptyOptions();
  });
};

export const prepareV2CharacterTest = (provider, extraFactories = [], setup = undefined) => {
  const suffix = `${Date.now()}-${Cypress._.random(1000, 9999)}`;
  const username = `v2-${provider}-${suffix}`;
  const password = '12345qwert';

  cy.viewport(1024, 900);
  cy.app('clean');
  cy.appFactories([
    ['create', 'user', { username, password, locale: 'en' }],
    ...extraFactories
  ]);
  if (setup) {
    cy.appEval(`
      user = User.find_by!(username: ${JSON.stringify(username)})
      ${setup}
    `);
  }

  cy.visit('/');
  cy.get('body').then(($body) => {
    const cookieClose = $body.find('a[data-test-id="close-cookie-banner"]');
    if (cookieClose.length > 0) cy.wrap(cookieClose).click();
  });
  cy.get('a[data-test-id="signin-link"]').click();
  cy.get('input[data-test-id="username-input"]').clear().type(username);
  cy.get('input[data-test-id="password-input"]').clear().type(password);
  cy.get('input[data-test-id="signin-button"]').click();

  cy.visit('/dashboard_v2');
  cy.contains('.collection-empty-state button', exactText('Create character')).should('be.visible').click();
  cy.get('[role="dialog"][aria-label="Create character"]').should('be.visible');
};

export const prepareV2FactoryCharacterTest = (
  provider,
  characterName,
  { factory = 'character', traits = [], data = {} } = {}
) => {
  const suffix = `${Date.now()}-${Cypress._.random(1000, 9999)}`;
  const username = `v2-${provider}-${suffix}`;
  const password = '12345qwert';

  cy.viewport(1024, 900);
  cy.app('clean');
  cy.appFactories([
    ['create', 'user', { username, password, locale: 'en' }]
  ]);
  cy.appEval(`
    user = User.find_by!(username: ${JSON.stringify(username)})
    traits = ${JSON.stringify(traits)}.map(&:to_sym)
    record = FactoryBot.create(${JSON.stringify(factory)}.to_sym, *traits, user: user, name: ${JSON.stringify(characterName)})
    character = record.type.constantize.find(record.id)
    overrides = ${JSON.stringify(data)}
    if overrides.any?
      character.data = character.data.attributes.merge(overrides)
      character.save!
    end
    character.id
  `);

  cy.visit('/');
  cy.get('body').then(($body) => {
    const cookieClose = $body.find('a[data-test-id="close-cookie-banner"]');
    if (cookieClose.length > 0) cy.wrap(cookieClose).click();
  });
  cy.get('a[data-test-id="signin-link"]').click();
  cy.get('input[data-test-id="username-input"]').clear().type(username);
  cy.get('input[data-test-id="password-input"]').clear().type(password);
  cy.get('input[data-test-id="signin-button"]').click();

  cy.visit('/dashboard_v2');
  cy.contains('.collection-item-title', exactText(characterName))
    .should('be.visible')
    .closest('.collection-item')
    .click();
  cy.contains('h1', exactText(characterName)).should('be.visible');
};

export const prepareV2Dc20CharacterTest = (characterName, data = {}) => prepareV2FactoryCharacterTest(
  'dc20',
  characterName,
  {
    factory: 'dc20_character',
    data: {
      level: 1,
      skill_points: 1,
      skill_expertise_points: 1,
      trade_points: 1,
      trade_expertise_points: 0,
      language_points: 0,
      ...data
    }
  }
);

export const editFirstAttribute = () => {
  cy.intercept('PATCH', '/frontend/*/characters/*.json*').as('updateAttribute');
  cy.get('.character-general .character-stat-section').first().within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-attribute-controls button[aria-label^="Increase"]:not(:disabled)').first().click();
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateAttribute').its('response.statusCode').should('equal', 200);
};

export const editAttributeInputs = (values) => {
  cy.intercept('PATCH', '/frontend/*/characters/*.json*').as('updateAttribute');
  cy.get('.character-general .character-stat-section').first().within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-attribute-input').should('have.length', values.length).each(($input, index) => {
      cy.wrap($input).clear().type(String(values[index])).should('have.value', String(values[index]));
    });
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateAttribute').its('response.statusCode').should('equal', 200);
};

export const rollFrom = (selector, expectedModifier) => {
  cy.intercept('POST', '/frontend/bots/characters/*.json*').as('rollCharacter');
  cy.get(selector).filter(':visible').first().click();
  cy.get('.roll-sheet').should('be.visible');
  if (expectedModifier !== undefined) {
    const sign = expectedModifier >= 0 ? '+' : '−';
    cy.contains('.roll-sheet .roll-tray-modifier', exactText(`${sign} ${Math.abs(expectedModifier)}`)).should('be.visible');
  }
  cy.get('.roll-sheet .roll-submit').click();
  cy.wait('@rollCharacter').its('response.statusCode').should('equal', 200);
  cy.get('.roll-sheet .roll-die').should('have.length.greaterThan', 0);
  cy.get('.roll-sheet .sheet-close-button').click();
  cy.get('.roll-sheet').should('not.exist');
};

export const addPathfinderLoreAndRoll = (name) => {
  cy.intercept('PATCH', '/frontend/pathfinder2/characters/*.json*').as('updateSkills');
  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-skill-add input').type(name).should('have.value', name);
    cy.contains('.character-skill-add button', exactText('Add skill')).click();
    cy.get('.character-skill input')
      .filter((_, input) => input.value === name)
      .should('have.length', 1)
      .clear()
      .should('have.value', '');
    cy.contains('.character-stat-heading button', exactText('Save')).should('be.disabled');
    cy.get('.character-skill input').filter((_, input) => input.value === '').last().type(name);
    cy.get('.character-skill input')
      .filter((_, input) => input.value === name)
      .closest('.character-skill')
      .within(() => cy.get('button[aria-label^="Increase"]:not(:disabled)').click());
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
  cy.contains('.character-skill', name).scrollIntoView().should('be.visible').within(() => {
    cy.get('.character-skill-rank[aria-label="Trained"] svg').should('exist');
  });
  rollFrom(`.character-skill:has(.character-skill-name:contains("${name}")) .character-skill-roll`);

  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-skill input')
      .filter((_, input) => input.value === name)
      .closest('.character-skill')
      .within(() => cy.contains('button', exactText('Remove')).click());
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
  cy.contains('.character-skill', name).should('not.exist');
};

export const addCthulhuSkillAndRoll = (name, value) => {
  cy.intercept('PATCH', '/frontend/cthulhu7/characters/*.json*').as('updateSkills');
  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-skill-add input').first().type(name).should('have.value', name);
    cy.get('.character-skill-add input[type="number"]').clear().type(String(value)).should('have.value', String(value));
    cy.contains('.character-skill-add button', exactText('Add skill')).click();
    cy.contains('.character-cthulhu-skill-editor .character-skill-name', exactText(name))
      .closest('.character-skill')
      .within(() => cy.get('input[type="checkbox"]').check());
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
  cy.contains('.character-skill', name)
    .should('have.class', 'character-skill-trained')
    .scrollIntoView()
    .should('be.visible');
  rollFrom(`.character-skill:has(.character-skill-name:contains("${name}")) .character-skill-roll`);

  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.contains('.character-cthulhu-skill-editor .character-skill-name', exactText(name))
      .closest('.character-skill')
      .within(() => cy.contains('button', exactText('Remove')).click());
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
  cy.contains('.character-skill', name).should('not.exist');
};

export const addFateSkillAndStunt = (skillName, stuntTitle, stuntDescription) => {
  cy.intercept('PATCH', '/frontend/fate/characters/*.json*').as('updateSkills');
  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.get('.character-skill-add input').type(skillName).should('have.value', skillName);
    cy.contains('.character-skill-add button', exactText('Add skill')).click();
    cy.contains('.character-skill-editor .character-skill-name', exactText(skillName))
      .closest('.character-skill')
      .within(() => cy.get('.character-skill-rank-controls button').last().click());
    cy.contains('.fate-stunts button', exactText('Add stunt')).click();
  });

  cy.get('.fate-stunt-editor').last().scrollIntoView().within(() => {
    cy.contains('label', exactText('Title')).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(stuntTitle).should('have.value', stuntTitle).and('be.focused');
    });
    cy.contains('label', exactText('Description')).invoke('attr', 'for').then((inputId) => {
      cy.get(`[id="${inputId}"]`).type(stuntDescription).should('have.value', stuntDescription).and('be.focused');
    });
    cy.contains('label', exactText('Skill')).invoke('attr', 'for').then((selectId) => {
      cy.get(`[id="${selectId}"]`).click();
      cy.contains('[role="option"]', exactText(skillName)).click();
    });
  });

  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);

  cy.contains('.character-skill', skillName).scrollIntoView().should('be.visible');
  rollFrom(`.character-skill:has(.character-skill-name:contains("${skillName}")) .character-skill-roll`);
  cy.contains('.fate-stunt h4', exactText(stuntTitle)).scrollIntoView().should('be.visible');
  rollFrom('.fate-stunt-heading button', 3);

  cy.get('.character-skills-section').within(() => {
    cy.contains('.character-stat-heading button', exactText('Edit')).click();
    cy.contains('.character-skill-editor .character-skill-name', exactText(skillName))
      .closest('.character-skill')
      .within(() => cy.contains('button', exactText('Remove')).click());
    cy.contains('.character-stat-heading button', exactText('Save')).click();
  });
  cy.wait('@updateSkills').its('response.statusCode').should('equal', 200);
  cy.contains('.character-skill', skillName).should('not.exist');
};

export const addInventoryItem = (name) => {
  cy.contains('.character-tab', exactText('Equipment')).click();
  cy.get('.equipment').should('have.attr', 'aria-busy', 'false');
  cy.contains('.equipment button', exactText('Add items')).click();
  cy.get('.equipment-category[aria-label="Items"]').click();
  cy.intercept('POST', '/frontend/*/characters/*/items.json*').as('addInventoryItem');
  cy.contains('.equipment-catalog-item strong', exactText(name))
    .closest('.equipment-catalog-item')
    .within(() => cy.contains('button', exactText('+')).click());
  cy.wait('@addInventoryItem').its('response.statusCode').should('be.oneOf', [200, 201, 204]);
  cy.contains('.equipment-toolbar button', exactText('Back')).click();
  cy.contains('.equipment-item strong', name).should('be.visible');
};

export const watchFrontendErrors = () => {
  const serverErrors = [];

  cy.intercept('/frontend/**', (request) => {
    request.on('response', (response) => {
      if (response.statusCode >= 500) {
        serverErrors.push(`${request.method} ${request.url}: ${response.statusCode}`);
      }
    });
  });

  cy.window().then((window) => {
    cy.spy(window.console, 'error').as('consoleError');
  });

  return () => {
    cy.get('@consoleError').should('not.have.been.called');
    cy.then(() => {
      expect(serverErrors, 'frontend requests with 5xx responses').to.deep.equal([]);
    });
  };
};

export const createCharacterAndOpenIt = (name) => {
  cy.intercept('POST', /\/frontend\/(?:[^/]+\/characters|characters\/import)\.json(?:\?.*)?$/).as('createCharacter');
  cy.contains('[role="dialog"] button', exactText('Create character')).click();
  cy.wait('@createCharacter').its('response.statusCode').should('equal', 201);
  cy.get('[role="dialog"]').should('not.exist');
  cy.contains('.collection-item-title', exactText(name))
    .should('be.visible')
    .closest('.collection-item')
    .click();
  cy.contains('h1', exactText(name)).should('be.visible');
};

export const openEveryCharacterTab = (tabNames) => {
  tabNames.forEach((tabName) => {
    cy.contains('.character-tab', exactText(tabName)).should('be.visible').click();
    cy.contains('.character-tab', exactText(tabName)).should('have.class', 'active');
    cy.get('.character-tab-content').should('exist');
    cy.get('.character-tab-content .form-error').should('not.exist');
  });
};
