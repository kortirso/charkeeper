# frozen_string_literal: true

module BotContextV2
  module Commands
    module Checks
      class Daggerheart
        include Deps[roll_command: 'services.bot_context_v2.commands.rolls.default']

        def call(arguments: [])
          type = arguments.shift
          target = arguments.shift
          result =
            case type
            when 'attr', 'attack' then attr_check(arguments)
            end

          {
            type: type,
            target: target,
            result: result,
            errors: nil
          }
        end

        private

        def attr_check(arguments)
          values = rolls(arguments)
          result_rolls = [
            values.dig(0, :rolls, 0),
            values.dig(1, :rolls, 0),
            values&.dig(2, :rolls, 0),
            *values[3].map { |item| item.dig(:rolls, 0) }
          ].compact

          {
            rolls: result_rolls,
            total: values[4],
            status: status(values.dig(0, :total), values.dig(1, :total)),
            advantage: values[5],
            bonus: values[6]
          }
        end

        def rolls(arguments) # rubocop: disable Metrics/AbcSize
          values = BotContextV2::Commands::Parsers::MakeCheck.new.call(arguments: arguments) # { adv: 1, bonus: 1 }
          hope_check = roll_command.call(arguments: [values[:hope_dice] || 'd12'])[:result]
          fear_check = roll_command.call(arguments: [values[:fear_dice] || 'd12'])[:result]
          adv_check = advantage_check(values)
          additional_checks = Array(values[:dices]).filter_map do |dice|
            roll_command.call(arguments: [dice])[:result]
          end

          total =
            hope_check[:total] +
            fear_check[:total] +
            (values[:adv].to_i.positive? ? adv_check&.dig(:total).to_i : (adv_check&.dig(:total).to_i * -1)) +
            additional_checks.sum { |item| item[:total] } +
            values[:bonus].to_i

          [hope_check, fear_check, adv_check, additional_checks, total, values[:adv].to_i, values[:bonus].to_i]
        end

        def advantage_check(values)
          return roll_command.call(arguments: [values[:adv_dice] || 'd6'])[:result] if values[:adv].to_i.positive?
          return roll_command.call(arguments: [values[:dis_dice] || 'd6'])[:result] if values[:adv].to_i.negative?

          nil
        end

        def status(hope_value, fear_value)
          return :crit_success if hope_value == fear_value

          hope_value > fear_value ? :with_hope : :with_fear
        end
      end
    end
  end
end
