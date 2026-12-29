FROM node:24-bookworm-slim
WORKDIR /app
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers MAPS_CHROMIUM=bundled
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && ./node_modules/.bin/playwright-core install --with-deps --only-shell chromium
COPY cloud.cjs server.cjs maps-url.js ./
USER node
CMD ["node","cloud.cjs"]
