FROM node:22-alpine
WORKDIR /app
COPY index.html model.js server.js ./
COPY assets/ ./assets/
USER node
EXPOSE 3000
CMD ["node", "server.js"]
