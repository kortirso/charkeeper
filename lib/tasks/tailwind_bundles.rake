# frozen_string_literal: true

require 'tailwindcss/ruby'

module TailwindBundles
  BUNDLES = {
    rails: ['app/assets/tailwind/rails.css', 'app/assets/builds/tailwind_rails.css'],
    v2: ['app/assets/tailwind/v2.css', 'app/assets/builds/tailwind_v2.css']
  }.freeze

  module_function

  def run(name, watch: false, exception: !watch)
    input, output = BUNDLES.fetch(name)
    command = [Tailwindcss::Ruby.executable, '-i', Rails.root.join(input).to_s, '-o', Rails.root.join(output).to_s]
    command.push('-w', 'always') if watch
    command << '--minify' unless watch || Rails.env.local?

    system(*command, exception: exception)
  end

  def watch_v2
    input, = BUNDLES.fetch(:v2)
    files = [Rails.root.join(input).to_s]
    sources = Rails.root.join('app/javascript/applications/CharKeeperApp/v2').to_s
    # Poll the source files so rebuilds also catch edits missed by Tailwind's filesystem watcher.
    checker = ActiveSupport::FileUpdateChecker.new(files, sources => %w[js jsx json ts tsx]) do
      run(:v2, exception: false)
    end
    checker.execute
    loop do
      sleep 1
      checker.execute_if_updated
    end
  end
end

namespace :tailwindcss do
  desc 'Build the shared Rails and V2 Tailwind bundles'
  task build_extra: :environment do
    TailwindBundles::BUNDLES.each_key { |name| TailwindBundles.run(name) }
  end

  desc 'Watch the shared Rails Tailwind bundle'
  task watch_rails: :environment do
    TailwindBundles.run(:rails, watch: true)
  rescue Interrupt
    puts 'Received interrupt, exiting tailwindcss:watch_rails'
  end

  desc 'Watch the V2 Tailwind bundle'
  task watch_v2: :environment do
    TailwindBundles.watch_v2
  rescue Interrupt
    puts 'Received interrupt, exiting tailwindcss:watch_v2'
  end
end

Rake::Task['assets:precompile'].enhance(['tailwindcss:build_extra'])

if Rake::Task.task_defined?('test:prepare')
  Rake::Task['test:prepare'].enhance(['tailwindcss:build_extra'])
elsif Rake::Task.task_defined?('spec:prepare')
  Rake::Task['spec:prepare'].enhance(['tailwindcss:build_extra'])
elsif Rake::Task.task_defined?('db:test:prepare')
  Rake::Task['db:test:prepare'].enhance(['tailwindcss:build_extra'])
end
