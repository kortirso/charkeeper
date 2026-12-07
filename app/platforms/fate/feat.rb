# frozen_string_literal: true

module Fate
  class Feat < Feat
    CHARACTER_ORIGIN = 'character'

    STATIC = 'static'

    enum :origin, { CHARACTER_ORIGIN => 0 }
    enum :kind, { STATIC => 0 }
  end
end
