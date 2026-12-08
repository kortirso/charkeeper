# frozen_string_literal: true

describe Frontend::ItemsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'GET#index' do
    context 'for logged users' do
      context 'for dnd' do
        before { create :item, type: 'Dnd5::Item' }

        it 'returns data', :aggregate_failures do
          get :index, params: { provider: 'dnd5', charkeeper_access_token: access_token }

          response_values = response.parsed_body.dig('items', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['items'].size).to eq 1
          expect(response_values.keys).to(
            contain_exactly(
              'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
              'modifiers'
            )
          )
        end
      end

      context 'for cthulhu7' do
        before do
          create :item, type: 'Cthulhu7::Item', slug: 'system-item'
          create :item, type: 'Cthulhu7::Item', slug: 'custom-item', user: user_session.user
        end

        it 'returns only system catalogue items', :aggregate_failures do
          get :index, params: {
            provider: 'cthulhu7', version: '0.5.15', charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :ok
          expect(response.parsed_body['items'].pluck('slug')).to eq ['system-item']
        end
      end

      context 'for pathfinder2' do
        before do
          create :item, type: 'Pathfinder2::Item'
          create :item, type: 'Pathfinder2::Item', user: user_session.user
        end

        it 'returns data', :aggregate_failures do
          get :index, params: { provider: 'pathfinder2', charkeeper_access_token: access_token }

          response_values = response.parsed_body.dig('items', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['items'].size).to eq 2
          expect(response_values.keys).to(
            contain_exactly(
              'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
              'modifiers'
            )
          )
        end

        context 'for 0.5.14 without homebrew' do
          it 'returns data', :aggregate_failures do
            get :index, params: { provider: 'pathfinder2', charkeeper_access_token: access_token, version: '0.5.14' }

            response_values = response.parsed_body.dig('items', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['items'].size).to eq 1
            expect(response_values.keys).to(
              contain_exactly(
                'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
                'modifiers'
              )
            )
          end
        end

        context 'for 0.5.14 with homebrew' do
          it 'returns data', :aggregate_failures do
            get :index, params: {
              provider: 'pathfinder2', charkeeper_access_token: access_token, version: '0.5.14', homebrew: 1
            }

            response_values = response.parsed_body.dig('items', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['items'].size).to eq 1
            expect(response_values.keys).to(
              contain_exactly(
                'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
                'modifiers'
              )
            )
          end
        end

        context 'for 0.5.15' do
          it 'returns data', :aggregate_failures do
            get :index, params: { provider: 'pathfinder2', charkeeper_access_token: access_token, version: '0.5.15' }

            response_values = response.parsed_body.dig('items', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['items'].size).to eq 2
            expect(response_values.keys).to(
              contain_exactly(
                'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
                'modifiers'
              )
            )
          end
        end
      end

      context 'for daggerheart' do
        before do
          create :item, type: 'Daggerheart::Item'
          create :item, type: 'Daggerheart::Item', user: user_session.user
          create :item, type: 'Daggerheart::Item', external_source: 'daggerheart_loot', external_id: 'external-1'

          user = create :user
          item = create :item, type: 'Daggerheart::Item', user: user
          book = create :homebrew_book
          create :user_book, user: user_session.user, book: book
          create :homebrew_book_item, homebrew_book: book, itemable: item
        end

        it 'returns data', :aggregate_failures do
          get :index, params: { provider: 'daggerheart', charkeeper_access_token: access_token }

          response_values = response.parsed_body.dig('items', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['items'].size).to eq 3
          expect(response_values.keys).to(
            contain_exactly(
              'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
              'modifiers'
            )
          )
        end

        context 'without homebrews' do
          it 'returns data', :aggregate_failures do
            get :index, params: { provider: 'daggerheart', charkeeper_access_token: access_token, version: '0.3.27' }

            response_values = response.parsed_body.dig('items', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['items'].size).to eq 1
            expect(response_values.keys).to(
              contain_exactly(
                'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
                'modifiers'
              )
            )
          end
        end

        context 'for homebrews' do
          it 'returns data', :aggregate_failures do
            get :index, params: { provider: 'daggerheart', homebrew: 1, charkeeper_access_token: access_token, version: '0.3.27' }

            response_values = response.parsed_body.dig('items', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['items'].size).to eq 2
            expect(response_values.keys).to(
              contain_exactly(
                'id', 'slug', 'kind', 'name', 'data', 'info', 'homebrew', 'has_description', 'original_name', 'features',
                'modifiers'
              )
            )
          end
        end
      end

      context 'for unknown' do
        it 'returns data', :aggregate_failures do
          get :index, params: { provider: 'unknown', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end
    end
  end
end
