# syntax=docker/dockerfile:1

# The production server as a container image: `docker build -t shark .`, then run it with the
# settings in "Deploying" in README.md. It listens on port 3000 and applies the migrations in
# drizzle/ when it starts.
#
# Three stages: one builds the app, one installs only what the built server needs at run time,
# and the last copies both into a small image that runs as an unprivileged user. Postgres,
# Drizzle, Better Auth and the rest are bundled into build/ by `pnpm build`, so only the few
# packages under "dependencies" in package.json are installed in the image.

# The Node image is pinned to a digest, so a build does not change under you. Dependabot
# proposes newer ones (.github/dependabot.yml). Its major version stays in step with .nvmrc and
# "engines" in package.json, by hand.
FROM node:24-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# Installs the pnpm named by "packageManager" in package.json.
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Install scripts run after the sources are copied: "prepare" needs them.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts
COPY . .
# The build runs the app to analyse it, which checks that the settings in src/env.ts are there.
# It reads none of them into build/: the server reads them when it starts. These stand-ins
# last for this one command and are not kept in the image.
RUN pnpm rebuild && \
	DATABASE_URL=postgres://build-only.invalid/none \
	ORIGIN=http://build-only.invalid \
	SMTP_URL=smtp://build-only.invalid \
	EMAIL_FROM=build-only.invalid \
	BETTER_AUTH_SECRET=build-only \
	pnpm build

FROM base AS runtime-dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
	pnpm install --prod --frozen-lockfile --ignore-scripts

FROM node:24-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
COPY --from=runtime-dependencies /app/node_modules node_modules
COPY --from=build /app/build build
COPY drizzle drizzle
COPY package.json ./
USER node
EXPOSE 3000
# For hosts that read it; most also take a health check of their own. Point theirs at /health
# too: it answers 503 while the database cannot be reached.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
	CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "build"]
