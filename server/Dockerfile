FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p uploads .cache && chown -R node:node uploads .cache
USER node
EXPOSE 5000
CMD ["node", "server.js"]
