FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS dependencies
WORKDIR /service
COPY package*.json download.mts ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund && node download.mts

FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
WORKDIR /service
COPY --from=dependencies /service/node_modules node_modules
COPY --from=dependencies /service/model model
COPY access.mts embed.mts garden.mts publication.mts server.mts main.mts ./
ENV NODE_ENV=production
USER node
EXPOSE 8787
HEALTHCHECK --start-period=5m --interval=30s --timeout=5s CMD ["node", "-e", "fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1))"]
CMD ["node", "--max-old-space-size=256", "main.mts", "--container"]
