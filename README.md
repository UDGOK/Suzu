# Suzu Health

Public introduction and virtual tour of the proposed Suzu Health clinic in Tulsa, Oklahoma. The images and 3D model are design studies. Appointments are not available through this site.

## Local development

Use Node.js 22 or 24 with npm.

```sh
npm ci
npm run dev
```

Open [the home page](http://localhost:3000/) or [the tour](http://localhost:3000/tour/).

## Deployment

Run `npm run build` from the project root. Deploy through the connected Vercel project using the Next.js framework preset. The owner library requires a server runtime. Leave the output directory on automatic. Run `npx next start` to check a production build locally.

## Owner library

The public build contains only a sign-in form and the reader. Configure `SUZU_OWNER_HASH` (hex salt, a colon, then 32 bytes of Node scrypt output encoded as hex), `SUZU_SESSION_KEY` (32 random bytes in hex) and `BLOB_READ_WRITE_TOKEN` for a private Vercel Blob store as server-only secrets. Rotate the session key when changing access. Unconfigured deployments deny access.

Upload the catalog and its referenced files to the private store under `owner/`. Only the authenticated file handler reads that prefix. Test a direct document request before sign-in and again after sign-out. Both requests must be denied. Never put the catalog, downloaded files, local environment or upload credentials into the working tree.

## Tour

Three.js loads the Blender scene on demand. Visitors can play or scrub the camera path, choose a room, walk with arrow keys or on-screen controls, and rotate the cutaway. The room gallery works without WebGL 2. Check all twelve room images and the 3D views after replacing any assets.

Keep restricted documents and credentials outside this repository and build output. See [visual credits](ATTRIBUTION.md) for font licenses and material sources.

## The Conservatory

The homepage uses native scroll position to animate eight stages of a sample visit. The guided player drives the same timeline. Wheel or touch movement returns control to the reader, and the soundtrack starts only after an explicit action. The care sections and gallery work independently of playback.

The visit descriptions and image selections live in `data/visit.js`. The room keys match the walk camera stops, so `/tour/?room=consult` opens the consultation room directly. Retest the handoff after changing either list. Verify both scroll directions, the details dialogs, audio pause and resume, small screens, and reduced motion before release.

## Individual pages

The public site includes a directory at `/visit/`, eight room routes under `/visit/<slug>/`, four care pathways under `/care/<slug>/`, the `/care/` directory and `/questions/`. The existing homepage anchors still work.

The static path lists are derived from `data/rooms.js` and `data/services.js`. Keep the three stages for each page aligned with the four entries in `data/chapters.js` (cover plus three scenes). Each scene has a focal point for the narrow crop. Chapters use scroll position with no scroll interception, and have a low-motion mode. The site shell owns one on-demand music player. Visual controls and route changes between public pages leave it playing. Tabs pause while hidden and only resume a visitor’s active session. Fresh visits, owner sign-in and error pages are silent.

The Still Garden master has a nine-second musical crossfade. The web asset at `public/suzu/motion/still-garden.mp3` includes 240 ms of adjacent audio at both ends of its 132-second period. Keep the period in `components/gardenPlayer.js` aligned with any replacement. The player decodes the track once and blends the overlap before looping. Check a full repeat, the end of the homepage guide, the tour links, the migraine volume control and the background/foreground transition after changes.


## Tour layout

The virtual tour uses the 80 × 40 ft, 3,200 sq ft concept with 17 zones. Three diagnostic spaces face the consultation and treatment side across the six-foot central gallery. Each treatment suite also opens to a rear gallery that leads to recovery. Reception faces a glazed atrium. This is a design visualization with illustrative furniture, doors and travel paths. Dimensions and clearances need field verification.

The chapter gallery uses stills from the film. The top-down locator comes from the Blender scene used for the web model. Each of the eight visit stories links to its corresponding camera. The additional views show the closed imaging suite, second treatment suite, private gallery and recovery. Use `/tour/?view=plan` for the interactive plan, `/tour/?view=guided` for the walkthrough or `/tour/?view=cutaway` to rotate the building. In `data/virtual_nav.mjs`, a camera record holds its key, label, XYZ eye and focus in plan feet, and focal length in mm. Positive plan Y runs toward the entrance. In Three.js use (X, Z, Y) × 0.3048. Use `/visit/body-imaging/` for the Suite 02 story and `/tour/?room=scan` to look at the standing photography bay. Press P or use the privacy control to operate the curved doors. The two views share one room. This illustrative bay is a concept and makes no clinical claim. The 65.5-second camera path and entry leaves are stored in the GLB. Keep the locator, collision mask, room renders and model together on future revisions.

The guided tour starts with a brief muted entrance preview. Its 12 chapters share one 54.5-second film in `public/suzu/cinema`. The 5-second shots overlap by half a second. Keep the Suite 02 door cues and matching posters in sync when re-editing. Reduced motion opens the gallery without loading the film. Free walk, Cutaway and the optional 3D camera path load the web model on demand. The lighting data in `public/suzu/light` depends on this model's geometry.

## Migraine care

The planned program at `/care/migraine/` starts quietly and includes a blank, printable four-week diary. Test both Letter and A4 print layout. No patient entries are collected. The `/owner/#migraine` shortcut filters the Files tab after authentication. Private documents belong in the protected store only.

## Search and message previews

The public route list, summaries and canonical host live in `data/search.mjs`. Add new public routes there and in the page definitions together. Keep the owner area out of both the public directory and search graph. A new build regenerates the XML sitemap, crawler guidance, `llms.txt`, icons and JPEG previews from the public content. Review the clinic status in the copy and structured data together before announcing opening details.

To change a video preview, update the shot map in `scripts/clips.mjs` and run `npm run clips -- home` for the homepage or `npm run clips` for all pages on a machine with FFmpeg and libx264. Commit the new silent MP4 files under `public/suzu/clips`. The build never needs FFmpeg. The footer shares the file on devices with file sharing and offers a download and canonical link separately. Link previews depend on each receiving app.

## Summer 2027 opening

Share `/waitlist/` directly in campaigns. Public calls to action open the same email form in a dialog. The short homepage invitation can be dismissed without entering an address. The form shows the exact scope of the opening email invitation. Each new signup stores that text. Older records remain limited to opening and booking announcements. Link to `/waitlist/#privacy` and `/waitlist/#stop` for the notice and opt-out form. It does not create a patient account, store a service preference, reserve an appointment or send an email.

Open `/owner/#waitlist` to search, export or remove signups. Contact records stay in private Blob storage under `waitlist/opening/`, apart from the owner file catalog. Preserve the private `waitlist/config/identity` object when migrating the store so duplicate detection keeps working. Exports require a confirmed authenticated same-origin POST. They omit stopped addresses and include each signup’s scope. A repeated public signup never undoes a stop. Deleting a record also deletes the local stop, so preserve required suppression records separately. Keep exports private, reconcile all opt-outs with the sending provider immediately before each send and dispose of stale copies. No mailing provider is connected to the form.

The public service menu is maintained in `data/menu.mjs`. Reconcile any clinical changes with the care guides and FAQ. Test the API with `node scripts/waittest.mjs` using its isolated in-memory store.

## Digital visit preview

The public /digital/ page is an in-memory simulation. Reloading clears progress. Keep it disconnected from patient accounts, clinical systems, contact records and analytics. The examples separate a released source report from its reviewed explanation. A corrected report invalidates the previous explanation until review. No credentials, private documents, model calls or real results belong in this repository.

For a quick check, switch between the app and web portal, try check-in, simulate a release, review it and return to the source to simulate a correction. Check that the previous summary disappears and the corrected value remains visible. Test the waitlist separately.

## Clinic dashboard preview

From the signed-in owner library, select Dashboard or use /owner/#dashboard. The separate dashboard.json fixture is read from the private owner store after session verification. Never commit the fixture, credentials, clinic prices or owner targets. Only the scheduling rules and interface live here. The sample workspace resets on exit and does not write records, contact vendors or patients, charge cards or call AI. Staff sign-in, clinical systems and financial integrations require separate production work. Never use the owner login for patient records.

After a production build the local test server accepts SUZU_TEST_DASHBOARD and SUZU_TEST_CATALOG file paths for isolated fictional fixtures. Check guest denial, the six suites, booking conflicts, optional photography, result correction, simulated checkout, reset and sign-out. Keep the live opening waitlist separate.

## Owner brand studio

Open `/owner/#brand` or choose Brand studio after sign-in. The 3D project tab still uses `#assets`. The authenticated file route streams the studio catalog, protected fonts, preview art, downloads and ZIPs from the private `owner/brand/` prefix. Preserve its paths when migrating stores. Public pages use only their existing website artwork and fonts. Never check the studio package or its catalog into the public repo.

The studio groups alternate formats by design. Each catalog item has a unique key, title, note and file list with relative path, size label, byte count and uppercase extension. Optional thumbnails are inline data URLs in the private JSON. The catalog also indexes kits by use. For future releases, keep file keys referenced by the studio stable, verify the generated ZIPs, upload the assets and publish the index last.

For isolated UI checks, set SUZU_TEST_BRAND to a local fixture directory containing catalog.json and the asset folders when running the existing test server. Use synthetic owner records. Verify unauthorized requests, direct hash navigation, logo choices, font rendering, preview/download consistency, MP4 range playback and post-logout access. Treat embroidery files as shop tests pending a physical sample.
