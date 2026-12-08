# Fill DB
To fill the DB with sample data, run the following command from the root of the repo
Make sure to fill out DB credentials in the .env file first
```bash
set -a && source assignment/a1/.env && set +a && mariadb -u "$DB_USER" -p"$DB_PASSWORD" "$DB_DATABASE" < assignment/a1/db/create.sql
```