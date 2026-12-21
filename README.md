# NoiseCut

NoiseCut helps SOC teams find the detection rules that waste time on false
positives. It is built with MongoDB, Express, React and Node.

You record your detection rules, the alerts they raise and each time you tune a
rule. The dashboard ranks the rules by the minutes spent on false positives.

Two calculations are left for you to write. See
[The two functions to write](#the-two-functions-to-write).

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

- Make sure `/noisecut` comes before the `?`. The string Atlas gives you usually
  ends in `/?...`, so change that to `/noisecut?...`. Without a name, Atlas uses
  a database called `test`.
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

## Start the web pages

Leave the server running and open a second PowerShell window in the project
folder:

```powershell
cd client
npm install
npm run dev
```

Open <http://localhost:5173>. The pages send their requests to the server on
port 5000. If you change `PORT` in `server/.env`, change it in
`client/vite.config.js` too.

## Run the tests

From inside `server`:

```powershell
npm test
```

The tests use a temporary database in memory and never touch Atlas. The first
run downloads MongoDB (about 900 MB), so it takes a few minutes.

## The two functions to write

Both are in `server/src/services/tuningMetrics.js`, marked `TODO (you)`. The
comment above each one lists its inputs, its result and its rules.

| Function | What it decides |
|---|---|
| `needsTuning` | Whether a rule gets the "Needs tuning" flag: at least 10 triaged alerts since the last tuning, at least 80% of them false positives |
| `getBeforeAfterRates` | The false positive rate before and after the last tuning |

Until you write them, they return `null` and the dashboard shows "Not calculated
yet". Everything else works.

For each function:

1. Open `server/tests/tuningMetrics.test.js` and remove `.skip` from its
   `describe.skip`.
2. Run `npm test` inside `server`. Its tests fail, because there is no code yet.
3. Write the function until they pass.
4. Refresh the dashboard to see the result.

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
| `GET /api/dashboard` | Every rule, ranked by minutes spent on false positives |

`PUT` changes only the fields you send. Errors always look like this:

```json
{ "error": { "message": "What went wrong", "fields": { "name": "Name is required" } } }
```

## If something does not work

| Message | What to check |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Type `npm.cmd` instead of `npm` |
| `.env: not found` | Create `server/.env` as shown above |
| `MONGODB_URI still contains a <placeholder>` | Replace every `<...>` in `server/.env` |
| `Could not connect to MongoDB` | Username, password, address, and Network Access in Atlas |
| `Could not start on port 5000` | Another program uses the port; change `PORT` in `server/.env` |
