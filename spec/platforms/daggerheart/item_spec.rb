# frozen_string_literal: true

describe Daggerheart::Item do
  describe '.loot' do
    [
      ['item', 1, 1, 'premium_bedroll'],
      ['item', 1, 2, 'piper_whistle'],
      ['item', 5, 60, 'belt_of_unity'],
      ['item', 6, 72, 'belt_of_unity'],
      ['consumables', 1, 1, 'stride_potion'],
      ['consumables', 6, 72, 'stardrop']
    ].each do |type, dices, roll, slug|
      it "returns #{slug} when #{dices}d12 roll for #{type} is #{roll}" do
        create :item, :daggerheart, slug: slug, kind: type
        allow(Charkeeper::Container.resolve('roll')).to receive(:call).with(dice: "#{dices}d12").and_return(roll)

        expect(described_class.loot(type: type, dices: dices)&.slug).to eq slug
      end
    end

    it 'rolls only d12 when dices param contains another dice' do
      create :item, :daggerheart, slug: 'piper_whistle', kind: 'item'
      allow(Charkeeper::Container.resolve('roll')).to receive(:call).with(dice: '1d12').and_return(2)

      expect(described_class.loot(type: 'item', dices: '1d100')&.slug).to eq 'piper_whistle'
    end
  end
end
