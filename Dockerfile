FROM node:22-alpine
WORKDIR /app
COPY index.html model.js server.js announcements.js ./
COPY assets/ ./assets/
COPY ["images (9).jpg", "images (10).jpg", "images (11).jpg", "images (12).jpg", "images (13).jpg", "./"]
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
