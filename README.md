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

Production images use an **immutable tag** `main-<12-char sha>-<unix timestamp>` (not `:latest`). The sha traces the commit; the timestamp lets Flux pick the newest build.

### GitHub Actions

On every push to `main`, [`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml) builds for `linux/amd64` and `linux/arm64` (the k3s server is ARM) and pushes:

```text
ghcr.io/ramto/lunara:main-<12-char-commit>-<unix-timestamp>
```

Uses `GITHUB_TOKEN` (`packages: write`). No PAT required in the workflow. You can also run it manually under **Actions → Publish image → Run workflow**.

Flux in the `lab` repo watches these tags and bumps the k3s Deployment automatically. Without Flux, copy the tag from the job log into the deploy manifest.

Build and run locally (any local tag is fine):

```sh
docker build -t lunara:dev .
docker run --rm -p 8080:80 lunara:dev
```

Open http://127.0.0.1:8080.

Build and push manually with the same tag format (normally GitHub Actions does this):

```sh
export REGISTRY=ghcr.io/ramto/lunara
export TAG="main-$(git rev-parse --short=12 HEAD)-$(date +%s)"
export IMAGE="$REGISTRY:$TAG"

docker login ghcr.io
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE" --push . && echo "Pushed $IMAGE"
```

The deploy manifest lives in the `lab` repo (`lunara/deployment.yaml`), for example `ghcr.io/ramto/lunara:main-a1b2c3d4e5f6-1765823456`. Flux `ImageUpdateAutomation` keeps it on the newest `main-*` tag.

Pull and run on another host:

```sh
docker pull "$IMAGE"
docker run --rm -p 8080:80 "$IMAGE"
```

Select Set birth details and enter local birth time. The calendar uses your browser time zone and the tropical zodiac. Birth details stay in browser storage. No API key is needed.
