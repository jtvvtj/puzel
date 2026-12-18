# Misma receta siempre: versiones fijas (npm ci) y sin permisos de administrador.
FROM node:24-slim AS armar
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=armar /app/node_modules ./node_modules
COPY --from=armar /app/dist ./dist
COPY --from=armar /app/servidor ./servidor
COPY package.json ./
RUN mkdir -p datos && chown node:node datos
USER node
VOLUME /app/datos
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/salud').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "servidor/index.ts"]
