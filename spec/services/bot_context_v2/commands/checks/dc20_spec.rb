# frozen_string_literal: true

describe BotContextV2::Commands::Checks::Dc20 do
  let(:dice) { instance_double(BotContextV2::Commands::Rolls::Default) }
  let(:check) { described_class.new(roll_command: dice) }

  it 'uses the best d20 before adding the bonus and help die' do
    results = [2, 20, 7, 3]
    allow(dice).to receive(:call) do |arguments:|
      total = results.shift
      { result: { rolls: [[arguments.first, total]], total: total } }
    end
    response = check.call(arguments: %w[save death --adv 2 --bonus 4 --help d6])
    expect(response[:result]).to eq(
      rolls: [['d20', 2], ['d20', 20], ['d20', 7], ['d6', 3]], total: 27, final_roll: 20, status: :crit_success
    )
  end

  it 'rejects unknown check types' do
    expect(check.call(arguments: %w[initiative self])).to eq(errors: ['Invalid command'])
  end
end
