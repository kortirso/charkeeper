# frozen_string_literal: true

describe BotContextV2::CharacterBot do
  let(:character) { Dc20::Character.find(create(:dc20_character).id) }
  let(:messages) { [] }

  let(:renderer) { BotContextV2::RepresentCharacterBot.new }
  let(:bot) { described_class.new(represent_character_command: renderer) }

  before do
    allow(renderer).to receive(:call).and_wrap_original do |method, **params|
      method.call(**params).tap { |response| messages << response[:result] }
    end
  end

  it 'renders DC20 checks including custom trades, languages and death saves', :aggregate_failures do
    commands = [
      '/check attr mig', '/check attr prime', '/check save death', '/check skill awareness',
      '/check trade arcana', '/check trade "Wood & Stone"', '/check language "Old High"', '/check attack "Hand Axe"'
    ]
    I18n.with_locale(:en) { bot.call(character: character, messages: commands) }
    labels = ['Might', 'Prime', 'Death save', 'Awareness', 'Arcana', 'Wood &amp; Stone', 'Old High', 'Hand Axe']
    labels.zip(messages).each { |label, message| expect(message).to include(label) }
    expect(messages.size).to eq commands.size
  end
end
