# NoiseCut

NoiseCut helps SOC teams find the detection rules that waste time on false
positives. It is built with MongoDB, Express, React and Node.

The project is being built in phases. Phases 1 and 2, the server, data models
and API, are in place.

## What you need

- Node.js 20.19 or later in version 20, or 22.12 or later
- A MongoDB Atlas account (the free tier is enough)

## Set up MongoDB Atlas

1. Create a cluster in [Atlas](https://cloud.mongodb.com).
2. Under **Database Access**, create a database user with a password. Give it
   read and write access.
3. Under **Network Access**, add your current IP address. If your address
   changes later, you need to add the new one.
4. Choose **Connect**, then **Drivers**, and copy the connection string.

## Set up the server

Run these in PowerShell from the project folder. The later server commands also
run from inside `server`:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

If you already have a `server/.env`, skip the copy: it would overwrite your file.

Open `server/.env` and set `MONGODB_URI` to your connection string:

- Keep `/noisecut` before the `?`. Without it, Atlas uses a database called
  `test`.
- URL-encode special characters in the password. For example, `@` becomes `%40`
  and `#` becomes `%23`.

`server/.env` contains your password. Git ignores it; never commit or share it.

## Add the sample data

```powershell
npm run seed
```

All sample names are fictional. The command refuses to run if the database
already has rules or alerts.

To start again with fresh sample data:

```powershell
node --env-file=.env src/seed/seed.js --reset
```

**Warning:** `--reset` deletes every rule and alert in the database named in
`server/.env`. Use a database that is only for NoiseCut.

## Start the server

```powershell
npm run dev
```

Open <http://127.0.0.1:5000/api/health>. You should see:

```json
{ "status": "ok", "database": "connected" }
```

The app has no login, so the server only accepts connections from your own
computer.

## API

| Method and path | What it does |
|---|---|
| `GET /api/rules` | List rules. Filters: `search`, `severity`, `source` |
| `POST /api/rules` | Create a rule |
| `GET`, `PUT`, `DELETE /api/rules/:id` | Read, change or delete a rule. A rule with alerts cannot be deleted |
| `POST /api/rules/:id/tunings` | Record a tuning: `note` and `date` |
| `GET /api/alerts` | List alerts, newest first. Filters: `search`, `rule`, `verdict`, `from`, `to` |
| `POST /api/alerts` | Create an alert |
| `GET`, `PUT`, `DELETE /api/alerts/:id` | Read, change or delete an alert |

`PUT` changes only the fields you send. Errors always look like this:

```json
{ "error": { "message": "What went wrong", "fields": { "name": "Name is required" } } }
```

## If it does not connect

| Message | What to check |
|---|---|
| `.env: not found` | Create `server/.env` as shown above |
| `MONGODB_URI still contains a <placeholder>` | Replace every `<...>` in `server/.env` |
| `Could not connect to MongoDB` | Username, password, address, and Network Access in Atlas |
| `Could not start on port 5000` | Another program uses the port; change `PORT` in `server/.env` |
