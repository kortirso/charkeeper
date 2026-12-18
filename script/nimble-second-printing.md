## Обновление каталога

`bin/rails runner script/sync_nimble_second_printing.rb` показывает изменения каталога и добавляемые персонажам черты без записи. Для применения используется `NIMBLE_APPLY=1 bin/rails runner script/sync_nimble_second_printing.rb`.

Скрипт загружает `db/data/nimble/second_printing.json`, меняет системные записи в транзакции и сохраняет их идентификаторы.
