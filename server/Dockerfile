# Development Dockerfile for server
FROM node:20-alpine

WORKDIR /app

# Install dependencies for Prisma
RUN apk add --no-cache openssl

# Copy workspace root files
COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY server/package*.json ./server/

# Install all dependencies
RUN npm install

# Copy shared package source
COPY packages/shared ./packages/shared

# Copy server source
COPY server ./server

# Generate Prisma client
WORKDIR /app/server
RUN npx prisma generate

EXPOSE 3001

CMD ["npm", "run", "dev"]
