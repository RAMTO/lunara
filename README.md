# Lunara

## Run the included build

From this directory run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8080. For deployment, serve the contents of dist at the web root.

## Development

Use Node.js 26.15 and pnpm 12.29.0. `package.json` pins pnpm via `packageManager`; with Corepack enabled, `corepack install` matches that pin.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite+. Run `node test.js` for transit checks and `pnpm build` to regenerate dist.

## Docker

The image runs a multi-stage build (Node builds `dist`, nginx serves it on port 80). City data ships as static `/places.json` inside the image.

Build and run locally:

```sh
docker build -t lunara:latest .
docker run --rm -p 8080:80 lunara:latest
```

Open http://127.0.0.1:8080.

Build and push to a registry (replace registry, name, and tag with yours):

```sh
export IMAGE=ghcr.io/OWNER/lunara:v1   # or docker.io/USER/lunara:v1

docker build -t "$IMAGE" .
docker login ghcr.io                   # or docker login for Docker Hub
docker push "$IMAGE"
```

Pull and run on another host:

```sh
docker pull "$IMAGE"
docker run --rm -p 8080:80 "$IMAGE"
```

Select Set birth details and enter local birth time. The calendar uses your browser time zone and the tropical zodiac. Birth details stay in browser storage. No API key is needed.
