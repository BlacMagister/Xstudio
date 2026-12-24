FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY android/res/drawable-nodpi ./android/res/drawable-nodpi
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY package.json server.js mcp.js ./
ENV HOST=0.0.0.0 PORT=3000
RUN mkdir /data && chown node:node /data
ENV XSTUDIO_DATA=/data
VOLUME /data
USER node
EXPOSE 3000
CMD ["node","server.js"]
