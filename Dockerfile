# Official Node.js LTS image (Alpine variant keeps the image small)
FROM node:22-alpine

# Run Node.js and Express in production mode
ENV NODE_ENV=production

# Set the working directory
WORKDIR /app

# Copy package files first so Docker can cache the install step
COPY package.json package-lock.json ./

# Install production dependencies only, using the exact locked versions
RUN npm ci --omit=dev

# Copy the application source
COPY server.js stock.js ./

# Run as the non-root user that the Node.js image provides
USER node

# The application listens on port 3000
EXPOSE 3000

# Start the application
CMD ["node", "server.js"]
