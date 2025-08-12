FROM node:18-alpine

# Install system dependencies
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    sqlite \
    curl \
    bash

# Create app directory
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S tempmail && \
    adduser -S tempmail -u 1001 -G tempmail

# Copy package files
COPY backend/package*.json ./backend/
COPY package*.json ./

# Install dependencies
RUN cd backend && npm ci --only=production && npm cache clean --force

# Install Haraka globally
RUN npm install -g haraka

# Copy application code
COPY backend/ ./backend/
COPY frontend/ ./frontend/
COPY database/ ./database/

# Create necessary directories
RUN mkdir -p logs database && \
    chown -R tempmail:tempmail /app

# Switch to non-root user
USER tempmail

# Expose ports
EXPOSE 3000 2525

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Start command
CMD ["npm", "run", "production"]
