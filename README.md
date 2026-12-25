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

Three.js loads the Blender scene on demand. Visitors can play or scrub the camera path, choose a room, walk with arrow keys or on-screen controls, and rotate the cutaway. The room gallery works without WebGL 2. Check all seven room images and the 3D views after replacing any assets.

The site is entirely public. Keep restricted documents and credentials outside this repository and build output. See [visual credits](ATTRIBUTION.md) for font licenses and material sources.
