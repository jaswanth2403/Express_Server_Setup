# sample_api

A starter **Node.js + Express backend** that connects to a **MySQL** database through the **Sequelize ORM**. It ships with a complete `usermanagement` module (signup, login with JWT, and a protected users list) and is meant to be a clean base for building more features on top.

This README explains what the project does, how it is organised, what every library is for, what each environment variable means, and how to get the server running from scratch.

---

## Table of contents

1. [What the application does](#1-what-the-application-does)
2. [Technology stack and why each library is used](#2-technology-stack-and-why-each-library-is-used)
3. [Project structure, file by file](#3-project-structure-file-by-file)
4. [How a request flows through the code](#4-how-a-request-flows-through-the-code)
5. [Environment variables (`.env`)](#5-environment-variables-env)
6. [Setup and initialization process](#6-setup-and-initialization-process)
7. [API endpoints](#7-api-endpoints)
8. [Database and ORM notes](#8-database-and-orm-notes)
9. [Known issues and things to improve](#9-known-issues-and-things-to-improve)
10. [Part 2: Recent changes, code, flow and open doubts](#10-part-2-recent-changes-code-flow-and-open-doubts)

---

## 1. What the application does

| Feature | Description |
|---|---|
| Server | Starts an Express HTTP server on the port given by `PORT`. |
| Database | Connects to MySQL on startup. If the connection fails, the process exits with an error. |
| Table creation | Outside production, Sequelize creates or updates the tables automatically from the model definitions. |
| Signup | `POST /signup` creates a user. The password is hashed with bcrypt before it is stored. |
| Login | `POST /login` checks email and password and returns a JWT valid for 1 hour. |
| Protected list | `GET /users` returns all users, but only when a valid JWT is sent in the `Authorization` header. |

---

## 2. Technology stack and why each library is used

Versions below are the ones currently installed in `node_modules` (from `package.json`).

### Runtime dependencies

| Library | Version | What it is | Why we use it here |
|---|---|---|---|
| **express** | 5.3.0 | Minimal web framework for Node.js. | Handles routing (`/users`, `/signup`, `/login`), reads JSON bodies, and runs middleware. Express 5 also forwards errors from `async` functions automatically. |
| **sequelize** | 6.37.8 | An **ORM** (Object-Relational Mapper). | Lets us describe a table as a JavaScript model (`User`) and then query it with methods like `findAll`, `create`, `findOne`, instead of writing raw SQL. It also manages the connection pool and can create tables from models. |
| **mysql2** | 3.27.0 | MySQL driver for Node.js. | Sequelize does not talk to MySQL itself. It needs a driver for the chosen dialect, and `mysql2` is that driver. It must be installed even though we never import it directly. |
| **dotenv** | 18.0.10 | Loads variables from a `.env` file into `process.env`. | Keeps configuration (database password, JWT secret, port) out of the source code. See [section 5](#5-environment-variables-env). |
| **bcrypt** | 6.0.0 | Password hashing library. | Turns a password into a one-way, salted hash. We store only the hash, so a leaked database does not reveal the real passwords. `bcrypt.compare` checks a password at login. |
| **jsonwebtoken** | 9.0.3 | Creates and verifies JSON Web Tokens (JWT). | After login, the server signs a token that contains the user `id` and `email`. Protected routes verify this token with `JWT_SECRET`, so the server does not need to store sessions. |
| **cors** | 2.8.6 | Express middleware for Cross-Origin Resource Sharing headers. | Lets a browser app running on another origin (for example a React app on `localhost:5173`) call this API. The current setting `origin: "*"` allows any origin. |

### Development dependency

| Library | Version | What it is | Why we use it here |
|---|---|---|---|
| **nodemon** | 3.1.14 | Watches files and restarts the server when they change. | Saves you from stopping and starting the server after every edit during development. It is not needed in production. |

### Built-in Node.js features used

- **ES modules** (`"type": "module"` in `package.json`): we use `import` / `export` instead of `require`.
- **`process.env`**: where the values from `.env` end up.

---

## 3. Project structure, file by file

```
sample_api/
├── .env                              # Secret and environment settings (NOT committed to git)
├── .gitignore                        # Tells git which files to ignore
├── .vscode/
│   └── extensions.json               # Recommends the Thunder Client extension in VS Code
├── app.http                          # Sample HTTP requests (for Thunder Client / REST Client)
├── package.json                      # Project metadata, scripts and dependency list
├── package-lock.json                 # Exact locked versions of every dependency
├── node_modules/                     # Installed packages (generated, NOT committed)
└── src/
    ├── server.js                     # Entry point: builds the Express app and starts it
    ├── config/
    │   └── database/
    │       └── db.js                 # Creates the Sequelize connection to MySQL
    └── usermanagement/               # One feature module, split into layers
        ├── models/
        │   └── user.model.js         # Defines the "User" table
        ├── services/
        │   └── user.service.js       # Database logic (create user, find user, list users)
        ├── controllers/
        │   └── user.controller.js    # HTTP logic (read request, call service, send response)
        ├── routes/
        │   └── user.routes.js        # Maps URLs and HTTP methods to controllers
        └── middleware/
            └── checkUser.js          # Checks the JWT before a protected route runs
```

### Root files

| File | Purpose |
|---|---|
| `package.json` | Lists the project name, the `start` script (`node src/server.js`), `"type": "module"`, and all dependencies. |
| `package-lock.json` | Records the exact version of every installed package so everyone gets the same versions. Commit it. |
| `.env` | Holds the real values for port, database and secrets. Never commit it. |
| `.gitignore` | Contains `.env` and `node_modules/` so they stay out of git. |
| `app.http` | Ready-made requests you can click to send from VS Code. |
| `.vscode/extensions.json` | Suggests the Thunder Client extension when someone opens the project in VS Code. |

### `src/` files

| File | Layer | What it does |
|---|---|---|
| `server.js` | Entry point | Loads environment variables, creates the Express app, adds the JSON parser and CORS, mounts the user routes, connects to the database, syncs tables (outside production), and starts listening on `PORT`. |
| `config/database/db.js` | Database config | Creates one shared `Sequelize` instance using `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`. Sets a connection pool (max 10 connections). Exports `connectDB()`, which runs `authenticate()` to test the connection. |
| `usermanagement/models/user.model.js` | Model | Defines the `User` model: `id` (auto-increment primary key), `name`, `age`, `isLegalAge`, `email` (unique), `password`, plus automatic `createdAt` and `updatedAt`. |
| `usermanagement/services/user.service.js` | Service | Contains the actual database work: `findAllUsers()` (without the password column), `createUser()` (hashes the password and sets `isLegalAge` when `age >= 18`), and `findUserByEmail()`. |
| `usermanagement/controllers/user.controller.js` | Controller | Handles HTTP. `getUsers` returns the list, `postUser` creates a user, and `getUser` (login) validates input, compares the password, and signs the JWT. |
| `usermanagement/routes/user.routes.js` | Routes | Connects URLs to controllers: `GET /users` (protected), `POST /signup`, `POST /login`. |
| `usermanagement/middleware/checkUser.js` | Middleware | Reads the `Authorization: Bearer <token>` header, verifies the token with `JWT_SECRET`, stores the decoded payload in `req.user`, and calls `next()`. |

---

## 4. How a request flows through the code

```
Client (Thunder Client / browser / app)
        │  HTTP request
        ▼
server.js            → express.json() parses the body, cors() adds headers
        │
        ▼
user.routes.js       → matches the URL and method
        │
        ▼
checkUser.js         → (only on GET /users) verifies the JWT
        │
        ▼
user.controller.js   → reads req.body / req.user, validates, builds the response
        │
        ▼
user.service.js      → business/database logic
        │
        ▼
user.model.js        → Sequelize model "User"
        │
        ▼
db.js (Sequelize)    → connection pool  ──►  MySQL database
```

Each layer has one job. Controllers do not talk to the database directly, and services do not know about `req` or `res`. This makes the code easier to test and change.

---

## 5. Environment variables (`.env`)

The application reads its settings from a file named `.env` in the project root. The `dotenv` library loads it. Each line is `KEY=value`, and every key is available as `process.env.KEY`.

> **Important:** `.env` is listed in `.gitignore`, so it is never committed. Share its keys with teammates through a secure channel, or give them a `.env.example` file without real values.

### The template

```env
PORT=4200
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-database-password
DB_NAME=sample_api
NODE_ENV=development
JWT_SECRET=replace-with-a-long-random-string
```

### What each variable means

| Variable | Example | Used in | Meaning and what to put |
|---|---|---|---|
| `PORT` | `4200` | `server.js` | The port the HTTP server listens on. The app will be reachable at `http://localhost:4200`. If it is missing, the code falls back to `3000`. Pick a free port number above 1024. |
| `DB_HOST` | `localhost` | `db.js` | The address of the MySQL server. Use `localhost` for a database on your own machine. For a remote or cloud database, put its host name or IP address here. |
| `DB_PORT` | `3306` | `db.js` | The port MySQL listens on. `3306` is the MySQL default. It is converted to a number with `Number()`. |
| `DB_USER` | `root` | `db.js` | The MySQL user the app logs in as. `root` works locally, but for real projects create a dedicated user with access only to `sample_api`. |
| `DB_PASSWORD` | `********` | `db.js` | The password of `DB_USER`. Never put a real password in source code or in this README. |
| `DB_NAME` | `sample_api` | `db.js` | The name of the database schema. It must already exist in MySQL, because Sequelize creates tables inside it but does not create the database itself. |
| `NODE_ENV` | `development` | `server.js` | The environment mode. `development` (or empty) means tables are created and updated automatically with `sequelize.sync({ alter: true })`. `production` means automatic table changes are skipped, so the tables must be created in advance (for example with migrations). |
| `JWT_SECRET` | a long random string | `user.controller.js`, `checkUser.js` | The secret key used to sign and verify JWTs. Anyone who knows it can forge tokens, so use a long random value (for example 64 characters) and keep it private. Changing it invalidates all tokens issued before. |

### Generating a strong `JWT_SECRET`

Run this in a terminal to generate a random value and paste it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Notes on the current `.env`

- `NODE_ENV=` is currently empty. An empty value is treated as "not production", so tables are auto-synced. Set it to `development` explicitly for clarity.
- `JWT_SECRET` is currently set to a short, guessable value. Replace it with a long random string (see above) before the app is shared or deployed.
- Write each line as `KEY=value` with no spaces around `=`. The file works with spaces, but the standard format avoids surprises.
- The `.env` file in this project currently contains a real database password. Treat it as sensitive, and change the password if this file has ever been shared.

### What `dotenv` does, step by step

1. `db.js` and `server.js` each contain `import "dotenv/config";`.
2. When Node runs that import, `dotenv` reads `.env` from the current working directory and copies each `KEY=value` into `process.env`.
3. After that, code such as `process.env.DB_HOST` returns the value from the file.
4. Because ES module imports run before the rest of the module, the variables are loaded before `new Sequelize(...)` runs in `db.js`. This is why the import is placed at the top of the file.

---

## 6. Setup and initialization process

### Prerequisites

| Requirement | Why |
|---|---|
| **Node.js** 18 or newer (Node 24.8 is installed on the machine where this project was set up) | Runs the server. Express 5 and Sequelize 6 need a modern Node version. |
| **npm** (installed with Node.js) | Installs the packages listed in `package.json`. |
| **MySQL server** (5.7+ or 8.x) | The database the application stores data in. |
| **Git** (optional) | For version control. |

### Step 1: Get the code

```bash
git clone <your-repository-url> sample_api
cd sample_api
```

Or open the existing `sample_api` folder.

### Step 2: Install dependencies

```bash
npm install
```

This reads `package.json`, downloads every package into `node_modules/`, and uses `package-lock.json` to keep the exact versions. The `bcrypt` package may download a prebuilt native binary during this step.

### Step 3: Create the database in MySQL

Connect with any MySQL client (MySQL Workbench, the `mysql` command, or the VS Code extension) and run:

```sql
CREATE DATABASE sample_api;
```

Sequelize creates the **tables** for you, but it does not create the **database**. The name must match `DB_NAME`.

### Step 4: Create the `.env` file

Create a file named `.env` in the project root and fill it in using [section 5](#5-environment-variables-env):

```env
PORT=4200
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-database-password
DB_NAME=sample_api
NODE_ENV=development
JWT_SECRET=paste-a-long-random-string-here
```

### Step 5: Start the server

```bash
npm start
```

This runs `node src/server.js`. When everything works, the console shows the following, in this order:

```
MySQL connected successfully
Database tables synced (non-production mode)
Server is running on port 4200
```

What happens internally during this start-up sequence:

1. **Imports load.** `dotenv` fills `process.env`, and `db.js` creates the Sequelize instance.
2. **Models register.** Importing `user.model.js` defines the `User` model on the Sequelize instance.
3. **Routes mount.** `app.use(userRoutes)` attaches the three user endpoints.
4. **`connectDB()` runs.** `sequelize.authenticate()` checks the database connection. On failure the process prints the error and exits with code 1.
5. **Tables sync.** In non-production mode, `sequelize.sync({ alter: true })` creates the `Users` table if it is missing, or adds or changes columns to match the model.
6. **Server listens.** `app.listen(PORT)` starts accepting HTTP requests.

### Step 6 (optional): Development mode with auto-restart

`nodemon` is installed but no script is defined for it yet. Run it directly:

```bash
npx nodemon src/server.js
```

To make this a script, add the following inside `"scripts"` in `package.json`:

```json
"dev": "nodemon src/server.js"
```

Then run `npm run dev`.

### Step 7: Test the server

Open `app.http` in VS Code with the Thunder Client extension installed, or run:

```bash
curl -X POST http://localhost:4200/signup -H "Content-Type: application/json" -d "{\"name\":\"Asha\",\"age\":25,\"email\":\"asha@example.com\",\"password\":\"secret123\"}"
```

---

## 7. API endpoints

Base URL: `http://localhost:<PORT>` (for example `http://localhost:4200`).

### `POST /signup`: create a user

Request body (JSON):

```json
{
  "name": "Asha",
  "age": 25,
  "email": "asha@example.com",
  "password": "secret123"
}
```

- `isLegalAge` is set automatically to `true` when `age >= 18`.
- The password is hashed with bcrypt and never returned.

Responses:

| Status | Body | When |
|---|---|---|
| `201` | `{ "message": "User created successfully", "user": { ... } }` | User created. |
| `400` | `{ "message": "..." }` | Missing field, or the email already exists. |

### `POST /login`: get a JWT

Request body (JSON):

```json
{
  "email": "asha@example.com",
  "password": "secret123"
}
```

| Status | Body | When |
|---|---|---|
| `200` | `{ "message": "Login successful", "token": "<jwt>", "user": { ... } }` | Credentials are correct. The token expires in 1 hour. |
| `400` | `{ "message": "Email and password are required" }` | Either field is missing. |
| `401` | `{ "message": "Password entered is incorrect" }` | Wrong password. |
| `404` | `{ "message": "User not found" }` | No user with this email. |

### `GET /users`: list all users (protected)

Send the token in the header:

```
Authorization: Bearer <token>
```

| Status | Body | When |
|---|---|---|
| `200` | `{ "message": "Users fetched successfully", "users": [ ... ] }` | Valid token. Passwords are excluded. |
| `400` | `{ "error": "Token is required" }` | No `Authorization` header. |
| `401` | `{ "error": "Invalid token" }` | Token is wrong, tampered with, or expired. |

---

## 8. Database and ORM notes

- **Table name:** Sequelize pluralises the model name, so the `User` model uses the table `Users`.
- **Columns:** `id` (integer, primary key, auto-increment), `name`, `age`, `isLegalAge` (boolean), `email` (unique), `password` (stores the bcrypt hash), `createdAt`, `updatedAt`.
- **Connection pool:** up to 10 connections, with a 30-second wait time and a 10-second idle timeout (set in `db.js`).
- **`sync({ alter: true })`:** compares the models with the real tables and changes the tables to match. This is convenient in development, but it can drop or rename data in some cases, so it is switched off when `NODE_ENV=production`. For production, use Sequelize migrations.
- **`logging: false`** in `db.js` hides the raw SQL. Set it to `console.log` while debugging to see each query.

---

## 9. Known issues and things to improve

These were found while documenting the project. They are listed here so they can be fixed in a later change.

1. **`app.http` uses the wrong port and route.** It calls `http://localhost:3000/user`, but the server runs on `PORT` (4200 in the current `.env`) and the route is `/users`. Update the URL to `http://localhost:4200/users`.
2. **The `app.http` file contains a live AWS Elastic Beanstalk URL.** Remove it if it is not needed, or keep it in a private file.
3. **Stale comment in `user.service.js`.** The line `// TODO: hash before saving` is out of date, because the password is already hashed with bcrypt. Remove the comment.
4. **Misspelled import name.** `user.service.js` imports bcrypt as `bycrypt`. It works, but `bcrypt` is clearer.
5. **No `dev` script.** `nodemon` is installed but not wired to an npm script (see Step 6).
6. **Weak JWT secret in `.env`.** Replace the current value with a long random string.
7. **CORS allows every origin** (`origin: "*"`). Restrict it to your frontend's address in production.
8. **Error responses are inconsistent.** Some use `message`, and the token middleware uses `error`.
9. **No test script.** `npm test` only prints an error message. Add tests when the project grows.
10. **Validation is minimal.** `createUser` does not check the format of the email, the length of the password, or the type of `age`.
11. **`/login` and `/users` are not clearly separated from `/signup`.** Consider a version prefix such as `/api/v1` as the project grows.

---

---

## 10. Part 2: Recent changes, code, flow and open doubts

This part covers the work that is in the working tree but **not committed yet** (the last commit is `cc8f07b Remove JWT secret value from README`). Parts 1 to 9 above still describe the project as a whole. Where this part and the earlier sections differ, this part describes the newer code.

### 10.1 What changed

| Change | File(s) | Summary |
|---|---|---|
| Profile picture upload | `middleware/multer.middlewear.js` (new), `routes/user.routes.js`, `controllers/user.controller.js` | `POST /signup` accepts an optional `profilePic` file. JPG and PNG only, 5 MB limit, saved with a random UUID name. |
| Static uploads | `server.js` | `/uploads/<filename>` serves the saved pictures. |
| `profilePic` column | `models/user.model.js` | Nullable string on `Users`. Stores the filename only. |
| Address model | `models/address.model.js` (new) | New `Addresses` table with `street` (optional) and `city` (required). |
| Associations | `models/index.js` (new) | `User` has many `Address`. Adds the `userId` foreign key with cascade delete. |
| Add address endpoint | `routes`, `controllers` (`postAddress`), `services` (`createAddressForUser`) | `POST /users/:userId/addresses`. |
| Users list with addresses | `services/user.service.js` (`findAllUsers`) | `GET /users` now includes each user's addresses. |
| Model loading | `server.js` | Imports `models/index.js` so both models and their link exist before the table sync. |
| New dependency | `package.json` | `multer` `^2.5.0`. Run `npm install` after pulling. |
| Cleanup | `services/user.service.js` | Removed the old `TODO: hash before saving` comment, since bcrypt hashing is already in place. |

### 10.2 The code that changed

**`src/server.js`**: the model import and the uploads route.

```js
import "./usermanagement/models/index.js"; // loads User, Address and their associations
import { UPLOAD_DIR } from "./usermanagement/middleware/multer.middlewear.js";

app.use("/uploads", express.static(UPLOAD_DIR));
app.use(userRoutes);
```

**`src/usermanagement/middleware/multer.middlewear.js`** (new): the upload rules.

```js
export const UPLOAD_DIR = path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = { "image/jpeg": ".jpg", "image/png": ".png" };
const MAX_FILE_SIZE = 1024 * 1024 * 5; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Random name: never trust the client-supplied filename.
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]),
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES[file.mimetype]) {
    const err = new Error("Only JPG or PNG images are allowed");
    err.code = "INVALID_FILE_TYPE";
    return cb(err);
  }
  cb(null, true);
};

export const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_FILE_SIZE } });

// Turns upload errors into clean 400 responses.
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "File must be 5 MB or less" : err.message;
    return res.status(400).json({ message });
  }
  if (err.code === "INVALID_FILE_TYPE") {
    return res.status(400).json({ message: err.message });
  }
  next(err);
};
```

**`src/usermanagement/models/user.model.js`**: the new column.

```js
profilePic: {
  type: DataTypes.STRING, // stored filename, e.g. "9f3c...-.jpg"
  allowNull: true,
},
```

**`src/usermanagement/models/address.model.js`** (new):

```js
const Address = sequelize.define("Address", {
  street: { type: DataTypes.STRING, allowNull: true },
  city: { type: DataTypes.STRING, allowNull: false },
}, { timestamps: true });
```

**`src/usermanagement/models/index.js`** (new): the link between the two tables.

```js
User.hasMany(Address, { foreignKey: "userId", onDelete: "CASCADE" });
Address.belongsTo(User, { foreignKey: "userId" });

export { User, Address };
```

**`src/usermanagement/routes/user.routes.js`**:

```js
router.get("/users", checkUser, getUsers);
router.post("/signup", upload.single("profilePic"), handleUploadError, postUser);
router.post("/login", getUser);
router.post("/users/:userId/addresses", postAddress);
```

**`src/usermanagement/controllers/user.controller.js`**: `postUser` passes the saved filename and cleans up on failure; `postAddress` is new.

```js
export const postUser = async (req, res) => {
  try {
    const user = await createUser({
      ...req.body,
      profilePic: req.file ? req.file.filename : null,
    });
    return res.status(201).json({ message: "User created successfully", user });
  } catch (error) {
    // The file was already written to disk; remove it if the user was not saved.
    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {});
    }
    return res.status(400).json({ message: error.message });
  }
};

export const postAddress = async (req, res) => {
  try {
    const address = await createAddressForUser(req.params.userId, req.body);
    if (!address) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(201).json({ message: "Address added", address });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};
```

**`src/usermanagement/services/user.service.js`**: the list now includes addresses, `createUser` stores `profilePic`, and `createAddressForUser` is new.

```js
import { User, Address } from "../models/index.js";

export const findAllUsers = () => {
  return User.findAll({
    attributes: { exclude: ["password"] },
    include: [{ model: Address, attributes: ["id", "street", "city"] }],
  });
};

export const createUser = async ({ name, age, email, password, profilePic }) => {
  const user = await User.create({
    name,
    age,
    email,
    password: await bycrypt.hash(password, 10),
    isLegalAge: Number(age) >= 18,
    profilePic,
  });
  const { password: _removed, ...safeUser } = user.toJSON();
  return safeUser;
};

// Returns null if the user doesn't exist
export const createAddressForUser = async (userId, { street, city }) => {
  const user = await User.findByPk(userId);
  if (!user) return null;
  return await Address.create({ userId, street, city });
};
```

**`package.json`**: `"multer": "^2.5.0"` added to `dependencies`.

### 10.3 The flow now

**Signup with a picture** (`POST /signup`, `multipart/form-data`):

```
Client sends name, age, email, password, profilePic
  │
  ▼
express.json()          skips it (not JSON)
  │
  ▼
upload.single           checks type (JPG/PNG) and size (5 MB), saves uploads/<uuid>.jpg
  │  on rejection ──► handleUploadError ──► 400
  ▼
postUser                createUser({ ...body, profilePic: req.file.filename })
  │
  ▼
createUser (service)    bcrypt hash, isLegalAge = age >= 18, User.create
  │  on failure ──► controller deletes the uploaded file, returns 400
  ▼
201 { user }            profilePic is the saved filename, or null
```

Signup with JSON works the same way, except multer is skipped and `profilePic` is `null`.

**Adding an address** (`POST /users/:userId/addresses`):

```
express.json()  ──►  postAddress  ──►  createAddressForUser(userId, { street, city })
                                          │
                              User.findByPk(userId)
                                 │ none ──► null ──► 404 "User not found"
                                 │ found
                                 ▼
                       Address.create({ userId, street, city }) ──► 201 { address }
```

**Listing users** (`GET /users`): `checkUser` verifies the JWT, then `findAllUsers` runs one LEFT JOIN of `Users` and `Addresses`. Each user comes back with an `Addresses` array, and passwords are excluded.

**Viewing a picture** (`GET /uploads/<filename>`): `express.static` serves the file directly. No controller runs.

### 10.4 Updated endpoints

| Endpoint | What changed |
|---|---|
| `POST /signup` | Accepts JSON or `multipart/form-data` with an optional `profilePic`. New `400` messages: `"Only JPG or PNG images are allowed"` and `"File must be 5 MB or less"`. The response `user.profilePic` is the saved filename or `null`. |
| `POST /users/:userId/addresses` | **New.** Body `{ "street": "...", "city": "..." }`. `city` required, `street` optional. Returns `201` with `address`, `400` if `city` is missing, or `404` if the user does not exist. |
| `GET /users` | Each user now includes an `Addresses` array (`id`, `street`, `city`). |
| `GET /uploads/<filename>` | **New.** Returns the picture. No token. `404` if the file does not exist. |

**Database:** `Users` gains `profilePic`. `Addresses` is new, with `userId` as a foreign key to `Users.id` and cascade delete. Both changes are applied on the next start in non-production mode.

### 10.5 Open doubts

These need a decision. Each note says what the code does today.

1. **Anyone can add an address to any user.** `POST /users/:userId/addresses` has no `checkUser`. Should it require a token, and should the token's `id` have to match `:userId`?
2. **Address validation is thin.** `city` is checked only by the database, so a missing city returns the raw Sequelize message. Should `street` also be required?
3. **`uploads/` is not in `.gitignore`.** Uploaded photos would be committed. Add it, the same as `node_modules/`?
4. **The upload path depends on the start folder.** `path.resolve("uploads")` uses the current working directory. Should it be built from the file's own location instead?
5. **The file type is trusted from the client.** A non-image sent as `image/jpeg` is saved as `.jpg`. The server picks the extension, so nothing executable can be saved, but the content is not checked. Is a content check needed?
6. **Pictures are public.** `/uploads` needs no token. The names are random, but anyone with the link can see them. Is that acceptable?
7. **Old files are never removed.** There is no endpoint to replace or delete a picture or an address. Should update and delete endpoints be added?
8. **`age` is not validated.** Multipart fields arrive as text, so `"abc"` becomes `NaN` and is written to an `INTEGER` column. Should `age` be checked first?
9. **The file name `multer.middlewear.js` has a typo.** Rename to `multer.middleware.js`? That means updating two imports.
10. **Login returns no addresses, but `GET /users` does.** Is that intended?

---

## License

ISC (as declared in `package.json`).
