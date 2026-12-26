# frozen_string_literal: true

module Dc20
  # Вычисляет остатки очков талантов и учитывает выбранные таланты в чертах персонажа.
  module TalentCalculations
    def remaining_paragon
      return 0 unless subclass == 'paragon'

      [3, 7, 10].count { |minimum| level >= minimum } - spent_paragon
    end

    def remaining_talents
      talent_points + selected_additional_talents + spent_paragon - selected_talents.values.sum
    end

    def spent_paragon
      talent_choices.count { |entry| entry['paragon'] }
    end

    def talent_picks(slug)
      talent_choices.select { |entry| entry['slug'] == slug }.flat_map { |entry| entry['picks'] }
    end

    def sorcerous_origins
      Array(selected_features['innate_power']) | (talent_picks('sorcerous_origin_expansion') & %w[
        ancestral_bloodline awakening_event unstable_soul
      ])
    end

    def improved_origin?(slug)
      (selected_features['innate_power'] == slug && main_class == 'sorcerer' && level >= 5) ||
        talent_picks('sorcerous_origin_expansion').include?("improve_#{slug}")
    end

    def pact_boons
      Array(selected_features['pact_boon']) | talent_picks('expanded_boon').grep(/\Apact_\w+\z/)
    end

    def improved_pacts
      talent_picks('expanded_boon').flat_map do |choice|
        next choice.split('+') if choice.include?('+')

        choice.delete_prefix('improve_') if choice.start_with?('improve_')
      end.compact
    end

    def signature_schools
      Array(selected_features['spell_school_initiate']) | talent_picks('expanded_spell_school')
    end

    def choice_bonus(slug)
      talent_choices.sum { |entry| entry.fetch('choice_bonus', {}).fetch(slug, 0) }
    end
  end
end
