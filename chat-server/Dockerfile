FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY auth.mjs store.mjs server.mjs space.mjs spirit-trace.mjs bot.mjs screen.mjs live.mjs index.mjs badwords.mjs team.mjs call.mjs hide.mjs draw.mjs strike.mjs teamStrike.mjs teamQuiz.mjs transcript.mjs house.mjs ./
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3400
CMD ["node", "index.mjs"]
