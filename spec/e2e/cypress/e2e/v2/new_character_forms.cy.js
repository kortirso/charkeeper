import {
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  selectNamedOption,
  selectRandomOption,
  watchFrontendErrors
} from './character_helpers';

const typeCharacterName = (name) => {
  cy.contains('label', /^Character name$/).invoke('attr', 'for').then((inputId) => {
    cy.get(`[id="${inputId}"]`).type(name);
  });
};

const systems = [
  {
    provider: 'dnd5',
    title: 'D&D 5',
    fill: () => {
      selectRandomOption('Species');
      selectRandomOption('Class');
    }
  },
  {
    provider: 'dnd2024',
    title: 'D&D 2024',
    fill: () => {
      selectRandomOption('Species');
      selectRandomOption('Class');
    }
  },
  {
    provider: 'nimble',
    title: 'Nimble',
    fill: () => {
      selectRandomOption('Ancestry');
      selectRandomOption('Class');
    }
  },
  {
    provider: 'dc20',
    title: 'DC20',
    fill: () => {
      selectRandomOption('Class');
      cy.contains('.checkbox-label', /^Use a standard ancestry$/).click();
      cy.get('.dc20-ancestry-group').first().find('summary').click();
      cy.get('.dc20-ancestry-feature .checkbox:not(.checkbox-disabled)').first().click();
    }
  },
  {
    provider: 'fallout',
    title: 'Fallout',
    fill: () => selectRandomOption('Origin')
  }
];

describe('New character forms in v2', () => {
  systems.forEach(({ provider, title, fill }) => {
    it(`creates ${title} and opens every character tab`, () => {
      const characterName = `${title} form ${Cypress._.random(100000, 999999)}`;
      prepareV2CharacterTest(provider);
      const assertNoErrors = watchFrontendErrors();

      selectNamedOption('Game system', title);
      typeCharacterName(characterName);
      fill();

      createCharacterAndOpenIt(characterName);
      openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
      assertNoErrors();
    });
  });

  [
    { provider: 'dnd5', title: 'D&D 5' },
    { provider: 'dnd2024', title: 'D&D 2024' }
  ].forEach(({ provider, title }) => {
    it(`imports ${title} from D&D Beyond JSON and hides manual fields`, () => {
      prepareV2CharacterTest(provider);
      const assertNoErrors = watchFrontendErrors();

      selectNamedOption('Game system', title);
      cy.contains('.checkbox-label', /^Import from D&D Beyond$/).click();
      cy.contains('label', /^Character name$/).should('not.exist');
      cy.contains('label', /^D&D Beyond JSON file$/).invoke('attr', 'for').then((inputId) => {
        cy.get(`[id="${inputId}"]`).selectFile('../fixtures/beyond5.json');
      });

      createCharacterAndOpenIt("Kortirso's Character");
      openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
      assertNoErrors();
    });
  });

  it('creates Cosmere with Homebrew setting and culture and opens every character tab', () => {
    const characterName = `Cosmere form ${Cypress._.random(100000, 999999)}`;
    prepareV2CharacterTest('cosmere', [], `
      setting = Cosmere::Homebrews::Setting.create!(user: user, title: { en: 'Roshar' })
      Cosmere::Homebrews::Culture.create!(user: user, title: { en: 'Alethi' }, info: { only: [setting.id] })
    `);
    const assertNoErrors = watchFrontendErrors();

    selectNamedOption('Game system', 'Cosmere');
    typeCharacterName(characterName);
    selectNamedOption('Setting', 'Roshar');
    selectRandomOption('Ancestry');
    selectNamedOption('Cultures (up to two)', 'Alethi');

    createCharacterAndOpenIt(characterName);
    openEveryCharacterTab(['General', 'Combat', 'Feats', 'Equipment', 'Notes']);
    assertNoErrors();
  });
});
