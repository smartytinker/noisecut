# NoiseCut

NoiseCut helps SOC teams find the detection rules that waste time on false
positives. You record your detection rules, the alerts they raise and each time
you tune a rule. The dashboard ranks the rules by the minutes spent on false
positives and shows whether tuning helped.

## Screenshots

**Dashboard**

![Dashboard ranking rules by false positive minutes](docs/dashboard.png)

**Rules list**

![Rules list with filters](docs/rules.png)

**Rule page with its tuning log**

![Rule page with its tuning log](docs/rule.png)

**Alerts list with filters**

![Alerts list with filters](docs/alerts.png)

## Features

**Dashboard**

- Ranks every rule by the total minutes spent on its false positives.
- Shows each rule's false positive rate. Pending alerts are left out.
- Flags a rule as "Needs tuning" when it has at least 10 triaged alerts since
  its last tuning and at least 80% of them are false positives.
- Compares the false positive rate before and after the last tuning.

**Rules**

- Add, view, edit and delete detection rules.
- Search by name or description, and filter by severity and source.
- Record tunings with a note and a date. Each rule keeps a tuning log.
- A rule that has alerts cannot be deleted.

**Alerts**

- Add, view, edit and delete alerts.
- Search by asset or notes, and filter by rule, verdict and date.
- Each alert is Pending, True Positive or False Positive. Any verdict except
  Pending needs the minutes spent.

**Throughout**

- The server checks all input and returns a message for each field with a
  problem.
- Pages show loading, error and empty states, with a Retry button when data
  cannot be loaded.
- Fictional sample data is included.

## Tech stack

| Part | Built with |
|---|---|
| Database | MongoDB Atlas, through Mongoose 9 |
| Server | Node.js, Express 5 |
| Client | React 19, React Router 7, Vite 7, plain CSS |
| Tests | Jest 30, Supertest 7, mongodb-memory-server 12 |

## Architecture

```
Browser -> Vite (port 5173) -> Express API (port 5000) -> MongoDB Atlas
           pages, and /api      routes -> controllers
           sent to the server   -> services -> models
```

```
server/
  src/
    app.js          builds the Express app; does not connect to a database
    server.js       connects to MongoDB, then listens on 127.0.0.1
    config/         the database connection
    routes/         which address runs which controller
    controllers/    read the request, call a service, send the response
    services/       the app's logic and database queries
    models/         the Rule and Alert schemas, with their validation
    middleware/     local-only check, id and filter checks, error handling
    seed/           the sample data and the script that loads it
    utils/          shared helpers and validators
  tests/            API and calculation tests
client/
  src/
    pages/          one component per page
    components/     forms, filters, badges and messages
    hooks/          loading data, forms and filters
    api/client.js   every request to the server goes through here
    utils/dates.js  converts between UTC and your time zone
```

- **Data:** an alert stores the id of its rule. Tunings are stored inside their
  rule.
- **Calculations:** the flag and the rates are in
  `server/src/services/tuningMetrics.js`. They take plain data and never touch
  the database.
- **Tuning time:** the last tuning is the one with the latest date, whatever
  order tunings were entered in. An alert at exactly that time counts as after.
- **Errors:** one error handler gives every API error the same shape. Unexpected
  errors are logged on the server, and the browser gets a general message.

## Setup

### What you need

- Node.js 20.19 or later in version 20, or 22.12 or later
- A MongoDB Atlas account (the free tier is enough)

### 1. Set up MongoDB Atlas

1. Create a cluster in [Atlas](https://cloud.mongodb.com).
2. Under **Database Access**, create a database user with a password. Give it
   read and write access.
3. Under **Network Access**, add your current IP address. If your address
   changes later, you need to add the new one.
4. Choose **Connect**, then **Drivers**, and copy the connection string.

### 2. Set up the server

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

### 3. Add the sample data

```powershell
npm run seed
```

The command refuses to run if the database already has rules or alerts.

To start again with fresh sample data:

```powershell
node --env-file=.env src/seed/seed.js --reset
```

**Warning:** `--reset` deletes every rule and alert in the database named in
`server/.env`. Use a database that is only for NoiseCut.

### 4. Start the server

```powershell
npm run dev
```

Open <http://127.0.0.1:5000/api/health>. You should see:

```json
{ "status": "ok", "database": "connected" }
```

### 5. Start the web pages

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

## API

| Method and path | What it does |
|---|---|
| `GET /api/health` | Whether the server is connected to the database |
| `GET /api/rules` | List rules. Filters: `search`, `severity`, `source` |
| `POST /api/rules` | Create a rule |
| `GET`, `PUT`, `DELETE /api/rules/:id` | Read, change or delete a rule |
| `POST /api/rules/:id/tunings` | Record a tuning: `note` and `date` |
| `GET /api/alerts` | List alerts, newest first. Filters: `search`, `rule`, `verdict`, `from`, `to` |
| `POST /api/alerts` | Create an alert |
| `GET`, `PUT`, `DELETE /api/alerts/:id` | Read, change or delete an alert |
| `GET /api/dashboard` | Every rule, ranked by minutes spent on false positives |

Limits: `minutesSpent` is a whole number from 0 to 1440. Names, sources and
assets can have up to 120 characters; notes and descriptions up to 2000. Alert
and tuning dates cannot be in the future.

`PUT` changes only the fields you send. Errors always look like this:

```json
{ "error": { "message": "What went wrong", "fields": { "name": "Name is required" } } }
```

## Tests

From inside `server`:

```powershell
npm test
```

Last run on 21 December 2026:

| Check | Result |
|---|---|
| Server tests | 171 passed, 0 failed, 0 skipped, in 6 test files |
| Client production build | Succeeded |

The tests cover the rules, alerts and dashboard API, validation limits, error
responses, the tuning calculations and the sample data. They use a temporary
database in memory and never touch Atlas. The first run downloads MongoDB (about
900 MB), so it takes a few minutes.

## Known limitations

- **No login.** Anyone using this computer can read and change the data. The
  server accepts connections only from the computer it runs on.
- **For local use.** Both parts run with their development commands. The server
  does not serve the built client, and there is no deployment setup.
- **Alerts are entered by hand.** There is no import from a SIEM or other tool.
- **Tunings cannot be edited or deleted** once they are recorded.
- **No paging.** The lists show every matching record, and the dashboard loads
  all rules and alerts to do its calculations. Large amounts of data will be
  slow.
- **A missing flag can mean "too early to tell".** After a tuning, a rule cannot
  be flagged until 10 new alerts have been triaged.
- **Small timing gap when deleting.** An alert added at the same moment its rule
  is deleted could be left without a rule.
- **The pages have no automated tests.** The build only shows that they compile.

## My experience using AI

I used Code0 in VS Code as the main coding tool, working in phases and
checking each one before continuing. I also used Claude to choose the idea,
plan, write prompts, review the project and draft documentation, including
this section. Claude wrote `needsTuning` and `getBeforeAfterRates`.

### Code0 tasks

1. **Planning.** Code0 turned my requirements into a five-phase plan.
   - Verified: reviewing the plan with Claude showed that it assumed a local
     MongoDB.
   - Outcome: I had it switch to Atlas, never read my `.env`, and stop after
     each phase.
2. **Server and API.** Code0 built the models, routes, validation and sample data.
   - Verified: Claude sent the running API blank fields, bad ids and invalid JSON.
     Each was refused with a 400 error.
   - Manual Verification : I added 5 rules and alerts and tested each of them.
   - Outcome: a working rules and alerts API.
3. **Automated tests.** Code0 set up Jest, Supertest and an in-memory database.
   - Verified: Claude ran the tests again on a fresh clone of this repo.
   - Manual Verification : Ran the tests myself and all 171 passed.
   - Outcome: its install command failed on my npm, so I installed from
     inside `server`.
4. **Dashboard layout.** A review with Claude found the Tuning column was cut off.
   Code0 moved the flag beside the rule name and added a phone layout.
   - Verified: Claude checked it at 1200px and phone width.
   - Manual Verification : Checked the dashboard at full width that should fit to the window.
   - Outcome: every column is visible.
5. **Input limits.** Code0 added limits for minutes and text length, with tests.
   - Verified: Claude sent 1441, 1440.5 and -1 minutes to the running API. Each was
     refused with a clear error.
   - Manual Verification : Entered all 1441 minutes in the form and saw the error.
   - Outcome: all 171 server tests pass.

### What I learned

- AI tools make assumptions. Code0's plan assumed a local MongoDB, and reviewing
  it before approval caught that early.
- Working in small steps helped me spot mistakes and fix them early.
- Passing tests don't prove everything works. They passed while a dashboard
  column was being cut off.
- Prompts need clear limits, such as "never read my `.env`" and "stop after
  each phase".
- React sends a request, Express handles it, and Mongoose reads or writes the
  data in MongoDB.
- The server must validate input, because anyone can skip the web form and call
  the API directly.
- Turning a SOC problem into code means choosing exact rules. "Noisy" became at
  least 10 triaged alerts and at least 80% false positives.

## If something does not work

| Message | What to check |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Type `npm.cmd` instead of `npm` |
| `.env: not found` | Create `server/.env` as shown above |
| `MONGODB_URI still contains a <placeholder>` | Replace every `<...>` in `server/.env` |
| `Could not connect to MongoDB` | Username, password, address, and Network Access in Atlas |
| `Could not start on port 5000` | Another program uses the port; change `PORT` in `server/.env` |
