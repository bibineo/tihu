FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY assets ./assets
COPY src ./src
COPY build.mjs .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/index.html .
COPY server ./server
COPY src/course.js src/game.js src/replay.js ./src/
USER node
EXPOSE 8080
CMD ["node", "server/start.js"]
