# Operations

## First setup

Linux/macOS:

```bash
export PB_SUPERUSER_EMAIL="owner@example.org"
export PB_STAFF_EMAIL="admin@example.org"
export PB_STAFF_NAME="OR Administrator"
export PB_STAFF_ROLE="admin"
bash scripts/setup-pocketbase.sh
bash scripts/start-pocketbase.sh
```

Missing passwords are prompted securely. Windows uses the corresponding `.ps1` scripts documented in `README.md`.

Local URLs are `http://127.0.0.1:8090/` for the app and `http://127.0.0.1:8090/_/` for the PocketBase dashboard.

The appointment board and case-detail API require login with an active account. Viewers can read; editors and admins can also add, edit, or delete appointments. Deploy the new migration with the frontend and run the normal start script to apply pending migrations.

## Add or update a staff account

Run the setup script again with the target email. A new email creates an account; an existing email updates the account, password, name, role, and active state.

```bash
export PB_SUPERUSER_EMAIL="owner@example.org"
export PB_STAFF_EMAIL="new-editor@example.org"
export PB_STAFF_NAME="New Editor"
export PB_STAFF_ROLE="editor"   # viewer, editor, or admin
unset PB_SUPERUSER_PASSWORD PB_STAFF_PASSWORD
bash scripts/setup-pocketbase.sh --skip-download
```

## Self-registration and promotion

Visitors can open `/register.html` from the login dialog and create an account. Every self-registered account starts as an active `viewer`; the page cannot request `editor` or `admin` rights.

To promote an existing viewer, sign in to the PocketBase dashboard as a superuser, open Collections → users, select the account, and change `role` to `editor` or `admin`. Alternatively, rerun the setup script with that email and the desired `PB_STAFF_ROLE`; note that the setup script also updates the account password, name, and active state.

Before public deployment, configure rate limiting for `POST /api/or-planner/register` at PocketBase or the reverse proxy and monitor unexpected registration volume.

## Data location

The default database directory is `pocketbase/pb_data`. Override it with `--data-dir` or `PB_DATA_DIRECTORY`. Production should use a persistent disk with explicit backup monitoring. Never place it inside `public/`: every file there can be downloaded without login.

## Production deployment direction

The discussed low-cost target is a small Linux VPS, with Hetzner CX23 as the current recommendation. That host was not provisioned; the app currently runs on an existing Linux server behind nginx with HTTPS.

Expected production topology:

```text
Internet → Caddy HTTPS → PocketBase on 127.0.0.1:8090
                           ├─ static frontend
                           └─ persistent pb_data
```

Still to implement before deployment:

- Review of the service account's privileges.
- Caddy configuration and domain/DNS instructions.
- Host firewall rules.
- Automated encrypted off-server backups and restore verification.
- Monitoring, log retention, and upgrade/rollback procedure.

## Production service

The live server runs the app through a `systemd` unit named `9-or-planning-board`, which calls `scripts/start-pocketbase.sh --skip-download`, starts at boot, and restarts after a crash. Do not also start the app by hand there; both copies would compete for the port and database.

To update: stop the service, back up all of `pb_data` to a private folder outside the repository, pull, then start it. Pending migrations are applied on start.

```bash
systemctl stop 9-or-planning-board
systemctl start 9-or-planning-board
systemctl status 9-or-planning-board
journalctl -u 9-or-planning-board -n 50
```

The three `scripts/*.sh` files are marked executable on that server. Git reports this as a change and may refuse to pull when an update touches them: run `chmod 644 scripts/*.sh`, pull, then `chmod 755 scripts/*.sh`.

## Frontend cache busting

`public/index.html` and `public/register.html` append one shared `?v=YYYYMMDDHHmm` Asia/Bangkok timestamp to every frontend CSS and JavaScript URL. Whenever deployed code changes, update every one of those query values in both HTML files before deployment and deploy the HTML and referenced assets together. This makes the browser request the new asset URLs without requiring users to perform a hard refresh.

The `static_cache.pb.js` hook sends `Cache-Control: no-cache` for frontend files so browsers check for a newer page on every visit. A page that is already open does not update itself; users must reload it after a deployment. If the frontend is hosted elsewhere, set the same header there for HTML.

## Troubleshooting

- If migrations fail, stop and inspect the full output; do not bypass them.
- If setup says the bootstrap port is occupied, choose another `--bootstrap-http` address.
- If the app cannot read cases, verify `public/config.js`, network access, and that the latest authenticated-read migration has run. Check that the user is logged in and active.
- If a time is rejected, check both browser conflict messaging and the PocketBase hook response.
- Always reproduce database issues against a temporary data directory first.
