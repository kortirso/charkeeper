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

export const prepareV2CharacterTest = (provider) => {
  const suffix = `${Date.now()}-${Cypress._.random(1000, 9999)}`;
  const username = `v2-${provider}-${suffix}`;
  const password = '12345qwert';

  cy.viewport(1024, 900);
  cy.app('clean');
  cy.appFactories([
    ['create', 'user', { username, password, locale: 'en' }]
  ]);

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
  cy.contains('.empty-character-state button', exactText('Create character')).should('be.visible').click();
  cy.get('[role="dialog"][aria-label="Create character"]').should('be.visible');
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
  cy.intercept('POST', '/frontend/*/characters.json*').as('createCharacter');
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
