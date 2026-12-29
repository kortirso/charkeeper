# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      class Equipment < SheetsContextV2::Pdf::Equipment
        def summary
          chests, rest = character.data.money.to_i.divmod(1000)
          bags, rest = rest.divmod(100)
          handfuls, coins = rest.divmod(10)
          { chests: chests, bags: bags, handfuls: handfuls, coins: coins }.map do |key, amount|
            { label: I18n.t(key, scope: 'services.sheets_context.gold'), value: amount }
          end
        end

        private

        def item_value(item)
          { tier: item.info['tier'] }
        end
      end
    end
  end
end
