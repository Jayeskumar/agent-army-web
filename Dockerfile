FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY public ./public
COPY tools ./tools
ENV PORT=4173
EXPOSE 4173
CMD ["node", "server.mjs"]
