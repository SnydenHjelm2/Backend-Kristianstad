Run all the following commands from the root of the repo.
Make sure you fill out the DB credentials in the .env file before

# Fill DB
Fills the DB with sample data / resets the DB to the sample data
I run MariaDB 13.1.2
```bash
set -a && source assignment/a1/.env && set +a && mariadb -u "$DB_USER" -p"$DB_PASSWORD" "$DB_DATABASE" < assignment/a1/db/create.sql
```

# Run Server
Runs the express server
```bash
node --env-file=assignment/a1/.env assignment/a1/app.js 
```

# Run commands
Runs the commands from the commands.txt file
```bash
node --env-file=assignment/a1/.env assignment/a1/cli.js --file assignment/a1/commands.txt
```

# Run CLI
Runs the CLI to enter commands manually
```bash
node --env-file=assignment/a1/.env assignment/a1/cli.js 
```