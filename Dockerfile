# Use a Node.js base image
FROM node:20-alpine

# Install ffmpeg and its dependencies
RUN apk add --no-cache ffmpeg

# Set working directory
WORKDIR /app


# Copy package.json and package-lock.json
COPY package*.json ./

# Install Node.js dependencies
RUN npm install

# Copy the rest of the application files
COPY . .


# Expose the port Next.js runs on
EXPOSE 3000

# Command to start the Next.js application
CMD ["npm", "run", "dev"]