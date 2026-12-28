# Runs the checks and the build. The app window itself runs on Windows, not in here.
FROM node:24.21.0-bookworm-slim

# The checks and the build do not open Electron, so its large program is not needed.
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

# Agents work in Git worktrees, and the tests use them.
RUN apt-get update && apt-get install --yes --no-install-recommends git && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY --chown=node:node . .
CMD ["npm", "run", "check"]
