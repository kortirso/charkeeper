# frozen_string_literal: true

class CustomResource < ApplicationRecord
  SIMPLE = 'simple'
  BAR = 'bar'
  SLOTS = 'slots'
  BINARY = 'binary'

  belongs_to :resourceable, polymorphic: true

  has_many :character_resources, class_name: 'Character::Resource', dependent: :destroy

  enum :kind, { SIMPLE => 0, BAR => 1, SLOTS => 2, BINARY => 3 }
end
