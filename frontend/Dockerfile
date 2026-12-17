FROM node:24-alpine AS build
WORKDIR /srv/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ .
ARG BUSTOS_API_ORIGIN=http://api:3411
ENV BUSTOS_API_ORIGIN=${BUSTOS_API_ORIGIN} NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /srv/frontend
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /srv/frontend/.next/standalone ./
COPY --from=build --chown=node:node /srv/frontend/.next/static ./.next/static
USER node
EXPOSE 3410
ENV PORT=3410 HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
