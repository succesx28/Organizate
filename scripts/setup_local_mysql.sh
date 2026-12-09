#!/usr/bin/env bash
# Creates the local MySQL databases and the application user using the
# credentials already present in .env. Development only.
#
#   sudo bash scripts/setup_local_mysql.sh        # root via auth_socket (Ubuntu default)
#   bash scripts/setup_local_mysql.sh --password  # MySQL root with a password (prompts, NO sudo)
#   MYSQL_ADMIN_HOST=127.0.0.1 bash scripts/setup_local_mysql.sh   # root without password over TCP
#   MYSQL_ADMIN_USER=otro bash scripts/setup_local_mysql.sh --password
#                                                # any MySQL user allowed to create users/databases
set -euo pipefail
cd "$(dirname "$0")/.."

db_url=$(grep '^DATABASE_URL=' .env | cut -d= -f2-)
db_user=$(echo "$db_url" | sed -E 's#mysql://([^:]+):.*#\1#')
db_pass=$(echo "$db_url" | sed -E 's#mysql://[^:]+:([^@]+)@.*#\1#')

admin_user="${MYSQL_ADMIN_USER:-root}"
# MYSQL_ADMIN_HOST=127.0.0.1 uses TCP (e.g. root without password over TCP)
admin_host=(${MYSQL_ADMIN_HOST:+-h "$MYSQL_ADMIN_HOST"})
if [[ "${1:-}" == "--password" ]]; then
  echo "Se pedirá la contraseña de MySQL del usuario '${admin_user}' (no la de Linux)."
  admin=(mysql -u "$admin_user" -p -h localhost)
else
  admin=(mysql -u "$admin_user" "${admin_host[@]}")
fi

echo "Configurando bases de datos y usuario '${db_user}'..."
"${admin[@]}" <<SQL
CREATE DATABASE IF NOT EXISTS organizate_dev    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS organizate_test   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS organizate_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${db_user}'@'localhost' IDENTIFIED BY '${db_pass}';
CREATE USER IF NOT EXISTS '${db_user}'@'127.0.0.1' IDENTIFIED BY '${db_pass}';
ALTER USER '${db_user}'@'localhost' IDENTIFIED BY '${db_pass}';
ALTER USER '${db_user}'@'127.0.0.1' IDENTIFIED BY '${db_pass}';
GRANT ALL PRIVILEGES ON organizate_dev.*    TO '${db_user}'@'localhost', '${db_user}'@'127.0.0.1';
GRANT ALL PRIVILEGES ON organizate_test.*   TO '${db_user}'@'localhost', '${db_user}'@'127.0.0.1';
GRANT ALL PRIVILEGES ON organizate_shadow.* TO '${db_user}'@'localhost', '${db_user}'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

if MYSQL_PWD="$db_pass" mysql -u "$db_user" -h 127.0.0.1 -e "SELECT 1" organizate_dev >/dev/null 2>&1; then
  echo "OK: el usuario '${db_user}' puede conectarse a organizate_dev."
else
  echo "ERROR: el usuario se creó pero no puede conectarse. Revisa la salida anterior." >&2
  exit 1
fi
