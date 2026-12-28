# frozen_string_literal: true

class CampaignSerializer < ApplicationSerializer
  ATTRIBUTES = %i[id name provider characters own pregens].freeze

  attributes(*ATTRIBUTES)

  def characters
    object.campaign_characters.includes(:character).map do |member|
      {
        id: member.id,
        character_id: member.character.id,
        name: member.character.name,
        is_pregen: object.pregens && member.character.user_id == object.user_id
      }
    end
  end

  def own # rubocop: disable Naming/PredicateMethod
    return false unless context
    return false unless context[:user]

    object.user_id == context[:user].id
  end
end
