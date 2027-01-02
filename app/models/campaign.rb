# frozen_string_literal: true

class Campaign < ApplicationRecord
  belongs_to :user

  has_many :campaign_characters, -> { order(:created_at, :id) }, class_name: '::Campaign::Character', dependent: :destroy
  has_many :characters, through: :campaign_characters
  has_many :channels, class_name: '::Channel', dependent: :destroy
  has_many :notes, class_name: '::Campaign::Note', dependent: :destroy
  has_many :items, class_name: '::Campaign::Item', dependent: :destroy
  has_many :custom_resources, as: :resourceable, dependent: :destroy

  scope :in_list_order, -> { order(:created_at, :id) }
  scope :dnd5, -> { where(provider: 'dnd5') }
  scope :dnd2024, -> { where(provider: 'dnd2024') }
  scope :pathfinder2, -> { where(provider: 'pathfinder2') }
  scope :daggerheart, -> { where(provider: 'daggerheart') }
  scope :dc20, -> { where(provider: 'dc20') }
  scope :cosmere, -> { where(provider: 'cosmere') }
end
