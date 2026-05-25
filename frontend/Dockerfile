# --------- Frontend Dockerfile (multi-stage) ---------
# Build the React app, then serve the static build with Nginx.
#
# Build:  docker build --build-arg REACT_APP_BACKEND_URL=https://votre-domaine.com -t aurelienutrition-frontend ./frontend
# Run:    docker run -p 80:80 aurelienutrition-frontend

# ===== Stage 1: build =====
FROM node:20-alpine AS builder

WORKDIR /app

# Build-time env: where the frontend should reach the API (no trailing slash)
ARG REACT_APP_BACKEND_URL
ENV REACT_APP_BACKEND_URL=${REACT_APP_BACKEND_URL}

# Cache yarn deps
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

# Copy sources & build
COPY . .
RUN yarn build

# ===== Stage 2: serve =====
FROM nginx:alpine

# Replace default config with our SPA + /api reverse-proxy config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the static build
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD wget -qO- http://localhost/ > /dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
