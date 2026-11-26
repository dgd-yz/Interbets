#!/usr/bin/env bash
# Backup diário do Interbets: banco (formato do pg_dump) e pasta de fotos.
# Rode NO SERVIDOR. Para agendar às 3h todo dia:
#   sudo cp deploy/backup.sh /opt/interbets-backup.sh && sudo chmod +x /opt/interbets-backup.sh
#   echo '0 3 * * * root /opt/interbets-backup.sh >> /var/log/interbets-backup.log 2>&1' | sudo tee /etc/cron.d/interbets-backup
#
# Restaurar o banco:   dokku postgres:import interbets-db < db_AAAA-MM-DD_HHMM.dump
# Restaurar as fotos:  tar -xzf uploads_AAAA-MM-DD_HHMM.tar.gz -C /var/lib/dokku/data/storage
set -euo pipefail

DEST="${BACKUP_DIR:-/var/backups/interbets}"
KEEP_DAYS="${KEEP_DAYS:-14}"
DB="${DB:-interbets-db}"
STORAGE_ROOT=/var/lib/dokku/data/storage
UPLOADS=interbets-uploads

mkdir -p "$DEST"
chmod 700 "$DEST"
STAMP="$(date +%Y-%m-%d_%H%M)"

dokku postgres:export "$DB" > "$DEST/db_$STAMP.dump"
tar -czf "$DEST/uploads_$STAMP.tar.gz" -C "$STORAGE_ROOT" "$UPLOADS"

# Mantém só os últimos KEEP_DAYS dias.
find "$DEST" -type f \( -name 'db_*.dump' -o -name 'uploads_*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete

echo "$(date -Is) backup ok: db_$STAMP.dump, uploads_$STAMP.tar.gz"
