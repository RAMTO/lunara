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

Production images use an **immutable git SHA tag** (not `:latest`), so Flux or another GitOps tool can point the cluster at an exact build.

### GitHub Actions

On every push to `main`, [`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml) builds for `linux/amd64` and `linux/arm64` (the k3s server is ARM) and pushes:

```text
ghcr.io/ramto/lunara:sha-<12-char-commit>
```

Uses `GITHUB_TOKEN` (`packages: write`). No PAT required in the workflow. You can also run it manually under **Actions → Publish image → Run workflow**.

After a green run, copy the tag from the job log and set it in your k3s deploy manifest (or let Flux track `sha-*` tags).

Build and run locally (any local tag is fine):

```sh
docker build -t lunara:dev .
docker run --rm -p 8080:80 lunara:dev
```

Open http://127.0.0.1:8080.

Build and push with a SHA tag (replace `OWNER` and registry if needed):

```sh
export REGISTRY=ghcr.io/ramto/lunara
export TAG="sha-$(git rev-parse --short=12 HEAD)"
export IMAGE="$REGISTRY:$TAG"

docker login ghcr.io
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE" --push . && echo "Pushed $IMAGE"
```

In your **deploy repo**, set the Deployment image to that ref, for example `ghcr.io/OWNER/lunara:sha-a1b2c3d4e5f6`. After each push, bump that tag in Git (CI or Flux `ImageUpdateAutomation` with a tag filter on `sha-*`).

Pull and run on another host:

```sh
docker pull "$IMAGE"
docker run --rm -p 8080:80 "$IMAGE"
```

Select Set birth details and enter local birth time. The calendar uses your browser time zone and the tropical zodiac. Birth details stay in browser storage. No API key is needed.
