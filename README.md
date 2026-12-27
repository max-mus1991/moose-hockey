# Moose Hockey

Schedule, box scores, stats and records for the Moose, with a password-protected admin area for entering games.

Plain HTML, CSS and JavaScript with no build step. Data is stored in Netlify Blobs, so there is no separate database to set up.

## Put it online

1. In Netlify, choose **Add new project**, then **Import an existing project**, and pick this GitHub repository. The settings come from `netlify.toml`.
2. Under the project's **Environment variables**, add `ADMIN_PASSWORD` with a password of at least 10 characters.
3. Deploy again so the password takes effect. After that, every push to `main` updates the site.

Never put the password in this repository.

## First setup

Open the site, choose **Admin sign in** at the bottom, then:

1. **Players**: paste the team, one per line, such as `Alex, Smith, 12, F`.
2. **Seasons and rosters**: add the season and mark who is full time or a sub.
3. **Games**: paste the schedule, or add games one at a time. After a game, choose **Enter result**.

To look around first, use **Backup**, then **Load sample data**. Clear it from the same page.

## Good to know

- Anyone with the link can see the site, including player names. Only someone with the password can change it.
- Everyone who enters games shares one password. Changing `ADMIN_PASSWORD` and redeploying signs everyone out.
- Exhibition games appear on the schedule but don't count in stats.
- To add highlights, edit a game and paste its YouTube link. Unlisted videos work, private ones don't.
- Goals against average uses the game length set under **Admin, Team** (45 minutes to start).
- Netlify deploy previews use separate data, so testing a change never touches the real record book.
- Download a backup now and then from **Admin, Backup**.

## Work on it

Node 20 or newer.

    npm install
    npm test
    npx netlify-cli dev

For local admin sign-in, put `ADMIN_PASSWORD=something-long` in a `.env` file, which Git ignores.

| Path | What it is |
| --- | --- |
| `public/stats.js` | Every calculation: records, stats, leaders, milestones |
| `public/views.js` | Public pages |
| `public/admin.js` | Admin pages |
| `public/styles.css` | Colors and layout |
| `netlify/functions/` | Sign-in, and loading and saving data |
| `test/` | Tests for the calculations |

The Overpass font is included under the SIL Open Font License (`public/fonts/LICENSE`).
