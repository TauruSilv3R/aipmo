FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY preview/package.json preview/package-lock.json ./preview/
RUN npm --prefix preview ci
COPY preview ./preview
RUN npm --prefix preview run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV API_PORT=8787
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY sample ./sample
COPY --from=frontend /app/preview/dist ./preview/dist
RUN mkdir -p /app/.data && chown -R node:node /app
USER node
EXPOSE 8787
VOLUME ["/app/.data"]
CMD ["npm", "start"]
