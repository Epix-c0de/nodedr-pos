# Backups, credit, wholesale, break bulk, expiry, expenses

## Backups
A backup is made daily (Settings > Backup) into `./backups` next to `docker-compose.yml`.
Set `BACKUP_HOST_DIR` in `.env` to a USB disk or synced folder so a lost computer does not
take the backups with it. A backup holds all records and the server's secret keys.

Restore (replaces current data; the previous database is kept beside it):

    docker compose stop backend
    docker compose run --rm --no-deps backend node scripts/restore.js /app/backups/<file>
    docker compose start backend

## Daily use
- Credit limit: Customers page (shop-wide) or the sliders icon (one customer). Admin only.
- Reminder: bell icon beside a balance opens WhatsApp with the message ready.
- Wholesale: set the price (and optional quantity) on the product; mark customers as wholesale.
- Break bulk: on the small item choose its bulk pack and units, then Expiry & bulk > Open pack.
- Expiry: Expiry & bulk. Assumes the earliest date is sold first.
- Expenses: Expenses page. Sales on credit count on the day of sale.

## Updating
Do NOT use Settings > Updates > "Update now": it installs the upstream NodeDR images and
removes these changes. Update with `docker compose up -d --build` from this source.
