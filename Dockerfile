FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY client/package.json ./client/package.json
RUN npm ci
COPY client ./client
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY server ./server
COPY --from=build /app/client/dist ./client/dist
EXPOSE 4000
CMD ["npm", "start"]
