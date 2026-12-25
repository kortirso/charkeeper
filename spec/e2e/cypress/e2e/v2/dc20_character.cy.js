import {
  createCharacterAndOpenIt,
  openEveryCharacterTab,
  prepareV2CharacterTest,
  rollFrom,
  selectNamedOption,
  prepareV2Dc20CharacterTest,
  watchFrontendErrors
} from './character_helpers';

describe('DC20 character skills in v2', () => {
  it('opens a legacy DC20 sheet from the list and downloads its PDF from the campaign', () => {
    prepareV2Dc20CharacterTest('Old traveller', {
      main_class: 'sorcerer', subclass: 'angelic', ancestries: ['beastborn'],
      skill_levels: { animal: 1 }, trade_knowledge: { Herbalism: 'int' }
    });
    const assertNoErrors = watchFrontendErrors();
    cy.appEval(`
      character = Dc20::Character.find_by!(name: 'Old traveller')
      campaign = FactoryBot.create(:campaign, user: character.user, name: 'Old roads', provider: 'dc20')
      FactoryBot.create(:campaign_character, campaign: campaign, character: character)
      character.id
    `).then((id) => {
      cy.viewport(390, 900);
      cy.contains('.content-nav-button', 'Campaigns').click();
      cy.contains('.collection-item-title', 'Old roads').click();
      cy.contains('.campaign-member', 'Old traveller').find('.campaign-pdf-link')
        .should('have.attr', 'href', `/en/characters/${id}.pdf`);
      cy.request({ url: `/en/characters/${id}.pdf`, encoding: 'binary' }).then(({ headers, body }) => {
        expect(headers['content-type']).to.include('application/pdf');
        expect(body.slice(0, 5)).to.eq('%PDF-');
      });
    });
    assertNoErrors();
  });

  it('assigns the starting array, shows passive scores and initializes resources once', () => {
    prepareV2Dc20CharacterTest('First steps', {
      main_class: 'champion', guide_step: 1, skill_points: 4, attribute_points: 12,
      abilities: { mig: -2, agi: -2, int: -2, cha: -2 }, health: { current: 9, temp: 0 }
    });
    const assertNoErrors = watchFrontendErrors();
    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('assign');
    cy.contains('.character-tab', /^General$/).click();
    cy.contains('.character-stat-section', 'Attributes').within(() => {
      cy.contains('button', /^Edit$/).click();
      cy.contains('button', 'Standard array').click();
      cy.contains('Attribute points left: 2').should('exist');
      cy.contains('button', 'Agility 1').click();
      cy.contains('button', 'Intelligence 0').click();
      cy.get('button[aria-label="Increase: Charisma"]').click().click();
      cy.contains('Attribute points left: 0').should('exist');
      cy.contains('button', /^Save$/).click();
    });
    cy.wait('@assign').its('response.body.character').then((pc) => {
      expect(pc.abilities).to.deep.equal({ mig: 3, agi: 0, int: 1, cha: 0 });
      expect(pc.skill_points).to.eq(5);
      expect(pc.health.current).to.eq(12);
      expect(pc.rest_points.current).to.eq(12);
    });
    cy.contains('details', 'Passive scores').find('.dc20-option-row').should('have.length', 4);
    cy.contains('details', 'Passive scores').should('contain.text', 'Awareness13');
    cy.contains('summary', 'Starting points left').click();
    cy.contains('details', 'Starting points left').should('contain.text', 'Skills5');
    assertNoErrors();
  });

  it('saves the rolled budget once and keeps point buy available before saving', () => {
    prepareV2Dc20CharacterTest('Roller', {
      guide_step: 1, attribute_points: 12, abilities: { mig: -2, agi: -2, int: -2, cha: -2 }
    });
    const assertNoErrors = watchFrontendErrors();
    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('roll');
    cy.contains('.character-tab', /^General$/).click();
    cy.contains('.character-stat-section', 'Attributes').within(() => {
      cy.contains('button', /^Edit$/).click();
      cy.contains('button', 'Roll 4').click();
      cy.contains('button', 'Point buy').click();
      cy.contains('Attribute points left: 12').should('exist');
      cy.contains('button', 'Roll 4').click();
      cy.contains('Attribute points left: 2').should('exist');
      cy.contains('button', /^Save$/).click();
    });
    cy.wait('@roll').then(({ request, response }) => {
      expect(request.body.character.starting_rolls).to.have.length(4);
      expect(response.body.character.attribute_points).to.eq(2);
      expect(response.body.character.guide_step).to.eq(null);
    });
    cy.contains('.character-stat-section', 'Attributes').contains('button', /^Edit$/).click();
    cy.contains('button', 'Roll 4').should('not.exist');
    assertNoErrors();
  });

  it('previews Prestige and exchanges an Epic Boon for a talent and a bonus', () => {
    prepareV2Dc20CharacterTest('Prestige', { level: 14, talent_points: 0, path_points: 0 });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.rows('feats').select { |row| row['origin'] == 'epic_boon' }.each { |row| Dc20::Feat.create!(row) }
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    cy.intercept('POST', '/frontend/dc20/characters/*/epic_boons.json*').as('boon');
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('Prestige · 15').should('exist');
    cy.contains('.combat-modifier', 'Epic Boon +1').should('exist');
    cy.contains('button', 'Advance to level 15').click();
    cy.contains('button', 'Confirm level 15').click();
    cy.contains('summary', 'Epic Boons').should('contain.text', 'Remaining · 1').click();
    selectNamedOption('Choose an Epic Boon', 'Epic Talent');
    cy.contains('button', 'Take boon').should('be.disabled');
    selectNamedOption('Bonus', '+4 skill points');
    [390, 1279, 1280].forEach((width) => {
      cy.viewport(width, 900);
      ['dark', 'light'].forEach((mode) => {
        cy.get('.ck-v2').invoke('attr', 'data-color-mode', mode);
        cy.get('.leveling-form').should(($form) => {
          expect($form[0].scrollWidth).to.be.at.most($form[0].clientWidth);
        });
      });
    });
    cy.contains('button', 'Take boon').click();
    cy.wait('@boon').its('response.body.character').should('include', {
      epic_boon_points: 0, remaining_talents: 1, skill_points: 7, path_points: 1, attribute_limit: 6
    });
    cy.contains('summary', 'Epic Talent · +4 skill points').should('exist');
    cy.contains('button', 'Take boon').should('not.exist');
    assertNoErrors();
  });

  it('builds a Finborn druid and switches to a saved wild form', () => {
    const name = 'Finborn druid';
    prepareV2CharacterTest('dc20', [], `
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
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
    cy.get('button[aria-label="Increase Skillful"]').click();
    selectNamedOption('Skill 1', 'Stealth');
    selectNamedOption('Skill 2', 'Raise the first skill’s mastery limit');
    [390, 1279, 1280].forEach((width) => {
      cy.viewport(width, 900);
      ['dark', 'light'].forEach((mode) => {
        cy.get('.ck-v2').invoke('attr', 'data-color-mode', mode);
        cy.get('.wild-forms').should(($editor) => {
          expect($editor[0].scrollWidth).to.be.at.most($editor[0].clientWidth);
        });
      });
    });
    cy.get('.wild-forms button[type="submit"]').click();
    cy.contains('.wild-forms', 'Otter').should('exist');
    selectNamedOption('Current form', 'Otter · 4/4 HP · 1 MP');
    cy.contains('.wild-forms', 'Otter · 4/4 HP · 0 MP').should('exist');
    assertNoErrors();
  });

  it('uses the extra trait point with reduced cost and lets the druid redirect damage', () => {
    const name = 'Grove druid';
    prepareV2Dc20CharacterTest(name, { main_class: 'druid', level: 9, health: { current: 8, temp: 0 } });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      pc = Dc20::Character.find_by!(name: 'Grove druid')
      CharactersContext::Dc20::UpdateCommand.new.call(character: pc, level: 9).fetch(:result)
      true
    `);
    cy.visit('/dashboard_v2');
    cy.contains('.collection-item-title', name).closest('.collection-item').click();
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Wild Forms$/).click();
    cy.contains('button', 'Add wild form').click();
    cy.contains('label', /^Form name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type('Hawk'));
    cy.contains('summary', 'Wild form traits').click();
    Cypress._.times(3, () => cy.get('button[aria-label="Increase Healthy"]').click());
    cy.contains('Trait points left: 0 · HP: 6').should('exist');
    cy.get('.wild-forms button[type="submit"]').click();
    cy.contains('.checkbox-label', 'Use reduced cost').click();
    selectNamedOption('Current form', 'Hawk · 6/6 HP · 0 MP');
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('.checkbox-label', 'Damage natural form (8)').click();
    cy.contains('.character-health-panel button', /^Damage$/).click();
    cy.contains('.checkbox-label', 'Damage natural form (7)').should('exist');
    cy.get('.character-health-value strong').should('have.text', '6');
    assertNoErrors();
  });

  const openClassFeatures = (className, name) => {
    prepareV2CharacterTest('dc20', [], `
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    selectNamedOption('Game system', 'DC20 0.11');
    cy.contains('label', /^Character name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type(name));
    selectNamedOption('Class', className);
    selectNamedOption('Ancestry', 'Human');
    createCharacterAndOpenIt(name);
    cy.contains('.character-tab', /^Feats$/).click();
    cy.contains('.feat-group', /^Class/).click();
    return assertNoErrors;
  };

  const openChoices = (title) => {
    const card = () => cy.contains('.feat-card', title);
    card().find('.feat-expand').then((button) => {
      if (button.attr('aria-expanded') !== 'true') cy.wrap(button).click();
    });
    card().find('[role="combobox"]').then((box) => {
      if (box.attr('aria-expanded') !== 'true') cy.wrap(box).click();
    });
  };

  it('limits active stances independently of known monk stances', () => {
    const assertNoErrors = openClassFeatures('Monk', 'Stance monk');
    const card = (name) => cy.contains('.feat-title', name).closest('.feat-card');
    ['Gazelle Stance', 'Turtle Stance'].forEach((choice) => {
      openChoices('Monk Stance');
      cy.contains('[role="option"]', choice).click();
      card(choice).should('exist');
    });
    cy.get('body').type('{esc}');
    const expand = (choice) => {
      card(choice).find('.feat-expand').then((button) => {
        if (button.attr('aria-expanded') !== 'true') cy.wrap(button).click();
      });
    };
    expand('Gazelle Stance');
    card('Gazelle Stance').contains('.checkbox-label', 'Active').click();
    card('Gazelle Stance').find('.checkbox-input').should('be.checked').and('be.enabled');
    expand('Turtle Stance');
    card('Turtle Stance').find('.checkbox-input').should('be.disabled');
    expand('Gazelle Stance');
    card('Gazelle Stance').contains('.checkbox-label', 'Active').click();
    card('Gazelle Stance').find('.checkbox-input').should('not.be.checked').and('be.enabled');
    expand('Turtle Stance');
    card('Turtle Stance').find('.checkbox-input').should('be.enabled');
    assertNoErrors();
  });

  it('applies two cleric domains and prevents a third selection at level one', () => {
    const assertNoErrors = openClassFeatures('Cleric', 'Domain cleric');
    ['Knowledge', 'Peace'].forEach((choice) => {
      openChoices('Divine Domain');
      cy.contains('[role="option"]', choice).click();
      cy.contains('.feat-title', choice).should('exist');
    });
    openChoices('Divine Domain');
    cy.contains('[role="option"]', 'War').should('be.disabled');
    cy.contains('[role="option"]', 'Extra mana').should('not.exist');
    cy.get('body').type('{esc}');
    cy.contains('.character-tab', /^General$/).click();
    cy.contains('.character-skills-section button', /^Edit$/).click();
    cy.contains('.character-skill-converter strong', /^Skill points: 10$/).should('exist');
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

  it('chooses a spell list once and spends two spellcaster paths', () => {
    prepareV2Dc20CharacterTest('Spellcaster paths', { main_class: 'commander', level: 4, path_points: 2 });
    const assertNoErrors = watchFrontendErrors();
    cy.intercept('PATCH', '/frontend/dc20/characters/*.json*').as('choosePath');
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('summary', /^Character path/).click();
    cy.get('button[aria-label="Spellcaster path"]').should('be.disabled');
    selectNamedOption('Spell list for your first spellcaster path', 'Bard');
    cy.get('button[aria-label="Spellcaster path"]').click();
    cy.wait('@choosePath').its('response.body.character').should('include', { spell_class: 'bard', spells: 2, path_points: 1 });
    cy.contains('label', 'Spell list for your first spellcaster path').should('not.exist');
    cy.get('button[aria-label="Spellcaster path"]').click();
    cy.wait('@choosePath').its('response.body.character').should('include', { spell_class: 'bard', spells: 3, path_points: 0 });
    cy.get('button[aria-label="Spellcaster path"]').should('be.disabled');
    assertNoErrors();
  });

  it('selects the same benefit twice within one Paragon Origin Increase', () => {
    prepareV2Dc20CharacterTest('Paragon talents', { level: 3, subclass: 'paragon', talent_points: 1 });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('summary', /^Talents/).click();
    cy.contains('.checkbox-label', 'Use a Paragon talent').click();
    selectNamedOption('Choose a talent', 'Origin Increase · General');
    selectNamedOption('Talent option 1', '+4 skill points');
    selectNamedOption('Talent option 2', '+4 skill points');
    cy.contains('summary', /^Talents/).parent().contains('button', /^Save$/).click();
    cy.contains('summary', /^Origin Increase$/).click();
    cy.contains('.dc20-detail', '+4 skill points · +4 skill points').should('be.visible');
    cy.contains('.checkbox-label', 'Use a Paragon talent').should('not.exist');
    cy.contains('summary', /^Talents/).should('contain.text', '1');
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

  const openRulesCharacter = (name, data) => {
    prepareV2Dc20CharacterTest(name, data);
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.load_feats
      true
    `);
    return watchFrontendErrors();
  };

  it('moves a second weapon into the hand and applies the multiple check penalty before dual wielding', () => {
    prepareV2Dc20CharacterTest('Two blades', { combat_expertise: ['weapon'] });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      pc = Dc20::Character.find_by!(name: 'Two blades')
      Dc20Catalog.rows('items').select { |row| %w[hand_axe short_sword].include?(row['slug']) }.each do |row|
        state = row['slug'] == 'short_sword' ? 'hands' : 'backpack'
        pc.items.create!(item: Dc20::Item.create!(row), states: Character::Item.default_states.merge(state => 1))
      end
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Equipment$/).click();
    cy.contains('.equipment-item', 'Hand Axe').find('[aria-label*="In hands"]').click();
    cy.contains('.equipment-storage', 'In hands').should('contain.text', 'Hand Axe');
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('.combat-attack', 'Hand Axe').within(() => {
      cy.contains('button', 'Quick Draw').click();
      cy.get('.combat-tag-popover').should('contain.text', 'Once per combat');
      cy.get('.combat-tag-popover button').click();
      cy.get('.combat-roll').click();
    });
    cy.contains('.roll-sheet label', 'Previous attacks').invoke('attr', 'for').then((id) => cy.get(`#${id}`).clear().type('1'));
    cy.get('.roll-mode-option.active').should('have.text', 'Disadvantage');
    cy.contains('.checkbox-label', 'Different weapon').click();
    cy.get('.roll-mode-option.active').should('have.text', 'Normal');
    cy.contains('.checkbox-label', 'Quick Draw').click();
    cy.get('.roll-mode-option.active').should('have.text', 'Advantage');
    cy.get('.roll-sheet .roll-submit').click();
    cy.get('.roll-sheet .roll-tray .roll-die').should('have.length', 2);
    assertNoErrors();
  });

  it('records gold as a single currency and prevents overdrafts', () => {
    prepareV2Dc20CharacterTest('Treasurer', {});
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Equipment$/).click();
    cy.get('.currency-value').should('have.length', 1).and('contain.text', 'Gold');
    cy.get('.currency-value strong').should('have.text', '0');
    cy.get('.currency-change input').clear().type('25');
    cy.contains('.currency-change button', '+').click();
    cy.get('.currency-value strong').should('have.text', '25');
    cy.get('.currency-change input').clear().type('30');
    cy.contains('.currency-change button', '−').click();
    cy.get('.currency [role="alert"]').should('contain.text', 'negative');
    cy.get('.currency-change input').clear().type('10');
    cy.contains('.currency-change button', '−').click();
    cy.get('.currency-value strong').should('have.text', '15');
    cy.appEval("Dc20::Character.find_by!(name: 'Treasurer').data.money").should('eq', 15);
    assertNoErrors();
  });

  it('shows equipment costs, adds a healing potion and consumes it from the backpack', () => {
    prepareV2Dc20CharacterTest('Apothecary', { health: { current: 1, temp: 0 } });
    cy.appEval(`
      require Rails.root.join('spec/support/dc20_catalog').to_s
      Dc20Catalog.rows('items').each { |row| Dc20::Item.create!(row) }
      true
    `);
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Equipment$/).click();
    cy.contains('button', 'Add items').click();
    cy.contains('summary', 'Custom equipment').click();
    cy.contains('.combat-modifier', 'Provoking · -1').scrollIntoView().should('be.visible');
    cy.contains('summary', 'Custom equipment').click();
    cy.get('.equipment-category[aria-label="Adventuring supplies"]').click();
    cy.contains('.equipment-catalog-item', 'Healing Potion · Tier 1').within(() => {
      cy.contains('Price: 10 gp').should('exist');
      cy.contains('button', '+').click();
    });
    cy.contains('button', /^Back$/).click();
    cy.contains('.equipment-item', 'Healing Potion').find('[aria-label="Use item"]').click();
    cy.contains('.equipment-item', 'Healing Potion').should('not.exist');
    cy.get('.currency-value strong').should('have.text', '0');
    cy.appEval("Dc20::Character.find_by!(name: 'Apothecary').data.health['current']").should('eq', 3);
    assertNoErrors();
  });

  it('allows extra maneuvers and shows Feint with its martial enhancements', () => {
    const assertNoErrors = openRulesCharacter('Extra maneuvers', {
      main_class: 'barbarian', maneuvers: ['heroic_pass_through', 'throw_creature'],
      abilities: { mig: 1, agi: 3, int: 0, cha: 0 }
    });
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('.disclosure-card-toggle', 'Actions and reactions').click();
    cy.contains('summary', 'Jump and fall').click();
    cy.contains('Jump up to 3 spaces horizontally or 1 vertically').should('be.visible');
    cy.contains('summary', 'Wild Magic · d20').click().parent().within(() => {
      cy.get('li').should('have.length', 20);
      cy.get('li').eq(1).should('contain.text', 'Take 4 true damage');
      cy.get('li').eq(18).should('contain.text', 'regain 4 HP');
    });
    cy.contains('.character-tab', /^General$/).click();
    cy.get('.character-identity button[aria-label="Level up"]').click();
    cy.contains('summary', 'Maneuvers').should('contain.text', 'Remaining · 0').click();
    cy.contains('summary', /^Utility$/).click();
    cy.contains('.checkbox-label', 'Heroic Tumble').should('exist');
    cy.contains('.checkbox-label', 'Feint').closest('.dc20-ancestry-feature').within(() => {
      cy.contains('summary', '1 AP').click();
      cy.contains('.dc20-enhancement', 'Unreadable').should('contain.text', '1 AP');
      cy.contains('.checkbox-label', 'Feint').click();
    });
    cy.contains('summary', 'Maneuvers').should('contain.text', 'Extra · 1');
    cy.visit('/dashboard_v2');
    cy.contains('.collection-item-title', 'Extra maneuvers').click();
    cy.contains('.character-tab', /^Feats$/).click();
    cy.contains('.feat-group', /^Maneuvers/).click();
    cy.contains('.feat-title', 'Feint').closest('.feat-card').within(() => {
      cy.get('.feat-expand').click();
      cy.contains('Martial enhancements').should('be.visible');
      cy.contains('.dc20-enhancement', 'Unreadable').should('be.visible');
    });
    assertNoErrors();
  });

  it('shows spell and enhancement durations and hides retired spells from selection', () => {
    const assertNoErrors = openRulesCharacter('Spell durations', { main_class: 'wizard' });
    cy.appEval(`
      pc = Dc20::Character.find_by!(name: 'Spell durations')
      pc.feats.create!(feat: Dc20::Feat.find_by!(origin: 'spell', slug: 'sorcery'))
      true
    `);
    cy.contains('.character-tab', /^Spells$/).click();
    cy.contains('summary', 'Sorcery').click();
    cy.contains('details[open] .dc20-enhancement', 'Multiple Effects').should('be.visible');
    cy.contains('button', 'Choose spells').click();
    cy.contains('summary', 'Sorcery').should('not.exist');
    cy.contains('summary', 'Time Stop').click();
    cy.contains('details[open] .dc20-detail', 'End of turn').should('be.visible');
    cy.contains('summary', 'Locate Target').click();
    cy.contains('details[open] .dc20-detail', '1 round').should('be.visible');
    cy.contains('summary', 'Gravity Well').click();
    cy.contains('details[open] .dc20-enhancement', 'Lingering').should('contain.text', 'Sustained');
    [390, 1279, 1280].forEach((width) => {
      cy.viewport(width, 900);
      ['dark', 'light'].forEach((mode) => {
        cy.get('.ck-v2').invoke('attr', 'data-color-mode', mode);
        cy.get('.domain-card-list details[open]').each(($card) => {
          expect($card[0].scrollWidth).to.be.at.most($card[0].clientWidth);
        });
      });
    });
    assertNoErrors();
  });

  it('learns Unholy Aura under Nullification and forgets it after reopening', () => {
    const assertNoErrors = openRulesCharacter('Divine spells', { main_class: 'cleric' });
    cy.contains('.character-tab', /^Spells$/).click();
    cy.contains('button', 'Choose spells').click();
    cy.contains('.domain-filter', 'Nullification').should('have.class', 'available').click();
    cy.contains('summary', 'Invisibility').should('not.exist');
    cy.contains('summary', 'Unholy Aura').click();
    cy.get('.domain-card-list details[open]').within(() => {
      cy.contains('Magical enhancements').scrollIntoView().should('be.visible');
      cy.contains('.dc20-enhancement', 'Grasping Wisps').should('contain.text', '1 MP');
    });
    cy.contains('.domain-card-list details[open] button', /^Learn$/).click();
    cy.contains('.domain-card-list details[open] button', /^Forget$/).scrollIntoView().should('be.visible');
    cy.visit('/dashboard_v2');
    cy.contains('.collection-item-title', 'Divine spells').click();
    cy.contains('.character-tab', /^Spells$/).click();
    cy.contains('summary', 'Unholy Aura').click();
    cy.contains('.domain-card-list details[open] button', /^Forget$/).click();
    cy.contains('No spells found.').should('be.visible');
    assertNoErrors();
  });

  it('learns Summon Aberration and calls a saved creature with a specific trait', () => {
    const assertNoErrors = openRulesCharacter('Arcane summons', { main_class: 'wizard' });
    cy.contains('.character-tab', /^Spells$/).click();
    cy.contains('button', 'Choose spells').click();
    cy.contains('summary', 'Summon Aberration').click();
    cy.contains('.domain-card-list details[open] .dc20-detail', '10 min').should('contain.text', 'Sustained');
    cy.contains('.domain-card-list details[open] .dc20-enhancement', 'Additional Creature').should('contain.text', '2 MP');
    cy.contains('.domain-card-list details[open] button', /^Learn$/).click();
    cy.contains('.domain-card-list details[open] button', /^Forget$/).scrollIntoView().should('be.visible');
    cy.contains('.character-tab', /^Summons$/).click();
    cy.contains('button', 'Add summon').click();
    cy.contains('.dc20-summons label', /^Name$/).invoke('attr', 'for').then((id) => cy.get(`[id="${id}"]`).type('Watcher'));
    selectNamedOption('Creature type', 'Aberration');
    cy.contains('summary', 'Creature traits').click();
    cy.contains('.checkbox-label', 'Blindsight (1)').click();
    cy.contains('.dc20-summons button', /^Save$/).click();
    cy.contains('.disclosure-card-toggle', 'Watcher · Aberration').should('exist');
    cy.contains('.dc20-summon-controls button', /^Summon$/).click();
    cy.contains('.dc20-summon-hp', '3/3 HP').should('be.visible');
    cy.contains('.dc20-summon-instance summary', 'Stat block').click();
    cy.contains('.dc20-summon-instance dt', 'Blindsight').should('be.visible');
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
      maneuvers: [{ slug: 'feint', origin_value: 'utility', title: 'Feint', description: '' }]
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

  it('enters Death’s Door once and trades healing for Bleeding before applying the kit cap', () => {
    prepareV2Dc20CharacterTest('DC20 wounds', {
      main_class: 'barbarian', level: 1, health: { current: 2, temp: 0 }, conditions_v2: { bleeding: 2, doomed: 1 },
      abilities: { mig: 1, agi: 1, int: 1, cha: 1 }
    });
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('button', 'Take start-of-turn damage').click();
    cy.get('.character-health-value strong').should('have.text', '0');
    cy.contains('button', 'Death save · DC 10').should('be.visible');
    cy.contains('Exhaustion 1').should('exist');
    rollFrom('button:contains("Death save · DC 10")', -1);
    selectNamedOption('Healing to spend on Bleeding', '2');
    cy.contains('.disclosure-card-toggle', 'Survival Kit').click();
    cy.contains('.checkbox-label', 'Limit the next heal to Bloodied (5)').click();
    cy.get('.character-health-panel input[type="number"]').clear().type('10');
    cy.contains('.character-health-panel button', 'Survival Kit').click();
    cy.get('.character-health-value strong').should('have.text', '5');
    cy.contains('button', 'Take start-of-turn damage').should('not.exist');
    cy.contains('button', 'Death save · DC 10').should('not.exist');
    cy.contains('.character-health-panel button', /^Heal$/).should('exist');
    assertNoErrors();
  });

  it('tracks a failed Might save and its DC until a full rest', () => {
    prepareV2Dc20CharacterTest('DC20 rest', { conditions_v2: { exhaustion: 1 } });
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Combat$/).click();
    cy.get('.character-rest-trigger').click();
    const activeRest = () => {
      selectNamedOption('Rest type', 'Complete long rest');
      selectNamedOption('4-hour periods without activity', '0');
    };
    activeRest();
    cy.contains('.checkbox-label', 'Failed the Might save against DC 10').click();
    cy.contains('.rest-form button', 'Take a rest').click();
    cy.contains('.rest-feedback', 'Rest completed').should('exist');
    activeRest();
    cy.contains('.checkbox-label', 'Failed the Might save against DC 15').should('exist');
    selectNamedOption('Rest type', 'Full rest');
    cy.contains('.rest-form button', 'Take a rest').click();
    cy.contains('.rest-feedback', 'Rest completed').should('exist');
    activeRest();
    cy.contains('.checkbox-label', 'Failed the Might save against DC 10').should('exist');
    assertNoErrors();
  });

  it('calculates fixed damage before resistance and shows legacy values for review', () => {
    prepareV2Dc20CharacterTest('DC20 fixed damage', {
      resistances: [['fire', 'resist', 'half'], ['fire', 'resist', '2'], ['fire', 'vulner', '1'], ['cold', 'immune']]
    });
    const assertNoErrors = watchFrontendErrors();
    cy.contains('.character-tab', /^Combat$/).click();
    cy.contains('.disclosure-card-toggle', 'Damage calculator').click();
    cy.get('.damage-effects-panel').within(() => {
      cy.get('input[type="number"]').type('8');
      cy.get('[role="combobox"]').click();
      cy.contains('[role="option"]', /^Fire$/).click();
      cy.get('.dc20-damage-result strong').should('have.text', '4');
      cy.get('[role="combobox"]').click();
      cy.contains('[role="option"]', /^Cold$/).click();
      cy.get('.dc20-damage-result strong').should('have.text', '0');
      cy.contains('button', 'Edit resistances').click();
      cy.contains('.damage-effect-row', 'Resistance ×½').should('exist');
      cy.contains('.damage-effect-row', 'Resistance -2').should('exist');
      cy.contains('.damage-effect-row', 'Vulnerability +1').should('exist');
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
