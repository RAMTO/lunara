# Lunara is a static site. Build dist, then serve it at the web root.
# Node 26 matches the project README. Corepack installs the pnpm pin from package.json.
# dist is plain files, so the build stage always runs on the builder's own CPU (no emulation).
# Only the nginx stage below differs per target platform (amd64 / arm64).
FROM --platform=$BUILDPLATFORM node:26-bookworm-slim AS build
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

# Install before copying source so this layer stays cached until dependencies change.
COPY package.json pnpm-lock.yaml ./
# node:*-slim images do not ship the corepack binary; install it, then use packageManager.
RUN npm install -g corepack && corepack enable && corepack install
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# Default nginx root is /usr/share/nginx/html and it listens on port 80.
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
