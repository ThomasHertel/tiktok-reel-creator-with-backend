FROM node:20-alpine

WORKDIR /app

COPY package.json tsconfig.json ./
RUN npm install --production=false

COPY src ./src

RUN npm run build

ENV NODE_ENV=production
ENV OUTPUT_DIR=/app/output

EXPOSE 4000

CMD ["node", "dist/server.js"]