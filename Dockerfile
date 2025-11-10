# Stage 1: Build the Angular application
FROM node:18-alpine AS build

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the Angular app for production
RUN npm run build

# Stage 2: Serve the app with NGINX
FROM nginx:1.25-alpine

# Install bash for the replacement script
RUN apk add --no-cache bash

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Copy built Angular app from build stage
COPY --from=build /app/dist/mushroom-sighting-ui /usr/share/nginx/html

# Copy API URL replacement script
COPY replace-api-url.sh /docker-entrypoint.d/40-replace-api-url.sh
RUN chmod +x /docker-entrypoint.d/40-replace-api-url.sh

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

# Start NGINX (entrypoint scripts run automatically)
CMD ["nginx", "-g", "daemon off;"]
