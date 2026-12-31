# Blog Platform

Milestones delivered:

- Milestone 1: Fully styled static SPA frontend (tabs, modals, mock data).
- Milestone 2: MySQL schema and PHP PDO DAO layer with test script.
- Milestone 3: FlightPHP CRUD API, Swagger, and Open Library related reading.
- Milestone 4: JWT authentication, role-based access, logging and frontend integration.

## Tech Stack

- Frontend: Bootstrap 5, vanilla JS, hash-based router
- Styling: Custom CSS theme (glassmorphism, gradients, dark theme)
- Icons: Bootstrap Icons
- Fonts: Google Fonts (`Inter`, `Playfair Display`)
- Data comes from the FlightPHP API via `frontend/js/api.js`.
- Backend (M2): PHP 8 + PDO (DAOs), MySQL 8, env-based config

## Project Structure

```
blog-platform/
  backend/
    .env.example
    .env                         # (not committed, create and copy .env.example)
    bootstrap.php                # loads .env
    database.sql                 # schema for all entities
    middleware/
    routes/
    services/
    dao/
      BaseDao.php
      UsersDao.php
      PostsDao.php
      CategoriesDao.php
      TagsDao.php
      CommentsDao.php
      PostTagsDao.php
    test_dao.php                 # CLI verification for DAOs
  frontend/
    index.html
    css/
      styles.css
    js/
      utils.js
      api.js
      admin.js
      modal.js
      navbar.js
      views.js
      router.js
      app.js
    assets/
  docs/
    ERD.png
```

## Features

- **SPA routing** via hash: instant navigation without page reloads.
- **Home** with hero, featured CTA, and post cards.
- **Post Detail** with category banner, metadata, tags, and comments list.
- **Auth pages** (`/login`, `/register`) with automatic sign-in after registration.
- **Profile** for updating your name, email and password.
- **Admin Dashboard** (`/dashboard`) with tabs for:
  - Posts, Categories, Tags, Users, Comments
  - Data tables with actions
  - Reusable modals for CRUD operations
- **Consistent design system**: typography, colors, chips, buttons, glass surfaces, tables, forms.

## Routes

- `/` — Home
- `/login` — Login
- `/register` — Register
- `/post/:id` — Post detail
- `/dashboard` — Admin dashboard
- `/profile` — Profile

## Admin Dashboard and CRUD Modals

Admin is implemented as a tabbed interface under `/dashboard`.

- **Posts**: create, edit, delete
- **Categories**: add, rename, delete
- **Tags**: add, rename, delete
- **Users**: create, edit details and roles, delete
- **Comments**: create, edit, approve, hide, delete

Dashboard changes are saved through the API. The active tab refreshes after a successful change.
Profile and dashboard saves show a brief on-screen confirmation. Form errors appear as on-screen messages.
Dashboard deletion uses an in-app dialog with Cancel and Delete buttons.

## Milestone 2 — Backend (Schema + DAOs)

### Database Schema (MySQL)

Entities (with constraints and indexes):

- `users` (id, name, email UNIQUE, password_hash, role [admin|user], created_at)
- `categories` (id, name UNIQUE, created_at)
- `posts` (id, author_id FK users, title, content, category_id FK categories, created_at)
- `tags` (id, name UNIQUE, created_at)
- `comments` (id, post_id FK posts CASCADE, user_id FK users SET NULL, content, status [visible|hidden], created_at)
- `post_tags` (post_id, tag_id) PK(post_id, tag_id), FKs CASCADE

Import the schema via `backend/database.sql` using phpMyAdmin or CLI:

- phpMyAdmin → Import → select `backend/database.sql`
- or CLI: `mysql -u root -p < backend\database.sql`

### DAO Layer (PHP PDO)

- `backend/dao/BaseDao.php` provides:
  - Shared PDO connection via `.env` (host, port, db, user, pass).
  - Helpers: `query/fetch/fetchAll/execute/lastInsertId`, transactions, pagination.
  - Dynamic builders: `buildInsert` (columns backticked), `buildUpdate`.
- Entity DAOs implement CRUD and specific queries:
  - `UsersDao`: `create/getById/getByEmail/listAll/update/delete`
  - `PostsDao`: `create/getById(list joins)/listAll(joins)/update/delete`
  - `CategoriesDao`: `create/getById/getByName/listAll/update/delete`
  - `TagsDao`: `create/getById/getByName/listAll/update/delete`
  - `CommentsDao`: `create/getById(joins)/listAll(joins)/listByPost/setStatus/update/delete`
  - `PostTagsDao`: `add/remove/getTagsForPost/getPostsForTag/replaceTagsForPost`

### Configure `.env`

Copy `.env.example` to `.env` and adjust:

- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_NAME=blog_platform`
- `DB_USER=root`
- `DB_PASS=` (set if your MySQL has a password)
- `DB_CHARSET=utf8mb4`

### Verify DAOs via CLI

Run the test script (PowerShell from project root):

```
php backend\test_dao.php
```

## Milestone 3 — REST API and Swagger

The FlightPHP API provides CRUD for users, categories, tags, posts, and comments.
Post tags are managed through `GET /posts/{id}/tags` and `PUT /posts/{id}/tags`.
The API also supports comment moderation and lookup by email or name.
Write requests use JSON. User creation takes a `password` and hashes it on the server.

### Run locally

1. Start MySQL and follow the schema and `.env` setup above. Import the seed only
   into a fresh database.
2. Use PHP 8 with PDO MySQL, mbstring, and cURL enabled in Apache’s PHP configuration.
   Run `composer install` inside
   `backend` to install FlightPHP, firebase/php-jwt and swagger-php.
3. Serve the project with Apache. Place it in `htdocs` or map an Apache Alias to
   the project directory. Enable `mod_rewrite` and allow `.htaccess` overrides
   with `AllowOverride All` for the project directory. Start Apache.
4. If your local site is mounted at `/blogplatform`, open
   [Swagger UI](http://localhost/blogplatform/backend/public/v1/docs/).
   The [OpenAPI JSON](http://localhost/blogplatform/backend/public/v1/docs/swagger.php)
   is available from the same directory. Substitute your local mount path as needed.

### Related reading

`GET /related-reading?q=PHP+programming` returns up to five books with titles,
authors, and links for a given blog topic. The service uses the
[Open Library Search API](https://openlibrary.org/dev/docs/api/search), which
requires no API key for this request. Requests time out after ten seconds.
Provider failures return a friendly HTTP `503` and are written to
`backend/logs/error.log`. Give the web server write access to that directory
or permission to create it under `backend`. On a post page, search for books using the category or enter another topic.

## Milestone 4 — Authentication and Frontend Integration

The frontend now uses the FlightPHP API to load and save blog data in MySQL.
Readers can register, comment on posts and manage their profiles. Admins can
manage all five entities from the dashboard.

### Access by role

| Role | Available actions |
| --- | --- |
| Visitor | Browse posts, categories, tags and visible comments, search Open Library, register and log in |
| User | All visitor actions, plus posting comments and editing their own profile |
| Admin | All user actions, plus creating, editing and deleting posts, categories, tags, users and comments, assigning tags and moderating comments |

### Local setup

1. Complete the database and Apache setup above. If upgrading from Milestone 3,
   run `composer install` in `backend/` to install the JWT library.
2. If `JWT_SECRET` is missing or empty in `backend/.env`, generate a secret with
   `php -r "echo bin2hex(random_bytes(32));"` and use the output as its value.
   Keep `backend/.env` private.
3. Make sure Apache can write to `backend/logs/`.
4. Open the [blog](http://localhost/blogplatform/frontend/index.html) through
   Apache. Adjust the URL if your project uses a different folder name.

### Demo accounts

These accounts are included in the sample database.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `amina@example.com` | `BlogAdmin2026!` |
| User | `marko@example.com` | `BlogDemo2026!` |

### Authentication and middleware

New accounts receive the `user` role. After login, the browser stores a
one-hour JWT in `sessionStorage` and sends it with API requests using the
`Authorization: Bearer` header. Logout removes the token from the browser.

Middleware verifies the token and checks the current role in the database.
Role changes take effect on the next request. The frontend redirects to login
on `401 Unauthorized` and displays an access message on `403 Forbidden`.

To test protected endpoints in Swagger, call `POST /auth/login` and paste
the returned token into **Authorize**.

### Logging

- `backend/logs/info.log` records the time, method, route, status, user ID and
  role for each request, plus successful logins, registrations and external API calls.
- `backend/logs/error.log` records failed logins, denied requests, database
  errors, unhandled exceptions and Open Library failures.

## ERD Draft

See `docs/ERD.png` for the Entity-Relationship Diagram.
