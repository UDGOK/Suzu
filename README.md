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

Run `npm run build` from the project root. Next.js exports the site to `out/`. Serve that directory over HTTPS at the root of a domain, with directory index support for `/tour/`. The project also includes settings for Vercel. No application keys or database are required.

## Tour

Three.js loads the Blender scene on demand. Visitors can play or scrub the camera path, choose a room, walk with arrow keys or on-screen controls, and rotate the cutaway. The room gallery works without WebGL 2. Check all twelve room images and the 3D views after replacing any assets.

The site is entirely public. Keep restricted documents and credentials outside this repository and build output. See [visual credits](ATTRIBUTION.md) for font licenses and material sources.

## The Conservatory

The homepage uses native scroll position to animate eight stages of a sample visit. The guided player drives the same timeline. Wheel or touch movement returns control to the reader, and the soundtrack starts only after an explicit action. The care sections and gallery work independently of playback.

The visit descriptions and image selections live in `data/visit.js`. The room keys match the walk camera stops, so `/tour/?room=consult` opens the consultation room directly. Retest the handoff after changing either list. Verify both scroll directions, the details dialogs, audio pause and resume, small screens, and reduced motion before release.

## Individual pages

The public site includes a directory at `/visit/`, eight room routes under `/visit/<slug>/`, three care pathways under `/care/<slug>/`, the `/care/` directory and `/questions/`. The existing homepage anchors still work.

The static path lists are derived from `data/rooms.js` and `data/services.js`. Keep the three stages for each page aligned with the four entries in `data/chapters.js` (cover plus three scenes). Each scene has a focal point for the narrow crop. Chapters use scroll position with no scroll interception, and have a low-motion mode. The site shell owns a single audio element. Client-side transitions preserve opted-in playback between pages. The same music control is available in the 3D tour. Hidden tabs pause playback.


## Tour layout

The virtual tour uses the 80 × 40 ft, 3,200 sq ft concept with 17 zones. Three diagnostic spaces face the consultation and treatment side across the six-foot central gallery. Each treatment suite also opens to a rear gallery that leads to recovery. Reception faces a glazed atrium. This is a design visualization with illustrative furniture, doors and travel paths. Dimensions and clearances need field verification.

The twelve gallery views and the top-down locator were rendered in Blender from the same scene as the web model. Each of the eight visit stories links to its corresponding camera. The additional views show the exam suite, second treatment suite, private gallery and recovery. Use `/tour/?view=plan` for the interactive plan, `/tour/?view=guided` for the walkthrough or `/tour/?view=cutaway` to rotate the building. In `data/virtual_nav.mjs`, a camera record holds its key, label, XYZ eye and focus in plan feet, and focal length in mm. Positive plan Y runs toward the entrance. In Three.js use (X, Z, Y) × 0.3048. Use `/visit/body-imaging/` for the Suite 02 story and `/tour/?room=scan` to look at the standing photography bay. This illustrative bay is a concept and makes no clinical claim. The 65.5-second camera path and entry leaves are stored in the GLB. Keep the locator, collision mask, room renders and model together on future revisions.

When WebGL reports a software renderer or guided rendering repeatedly stalls, Guided tour uses the twelve rendered views with a timed transition and optional full 3D playback. Free walk and Cutaway still open the complete Blender model. On hardware-accelerated devices the guided path remains the default.
