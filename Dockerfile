# Static build of the PM tool, served by a small Caddy file server.
#
# The app is a single-page app with no backend, so this is only a file server.
# Mount it at a sub-path by setting PM_BASE at build time (default "/pm/"); the
# asset URLs the browser requests carry that prefix, so a reverse proxy in front
# may strip it.

FROM node:22.21.1-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

ARG PM_BASE=/pm/
ENV PM_BASE=$PM_BASE

# Address the Feedback button writes to. Empty by default, which hides the
# button rather than shipping a mailbox nobody reads. See .env.example.
ARG VITE_FEEDBACK_TO=""
ENV VITE_FEEDBACK_TO=$VITE_FEEDBACK_TO

RUN npm run build

FROM caddy:2.10.2-alpine
COPY --from=build /app/dist /srv
EXPOSE 80
CMD ["caddy", "file-server", "--root", "/srv", "--listen", ":80"]
