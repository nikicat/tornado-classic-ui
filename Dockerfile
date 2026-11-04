FROM docker.io/library/node:14-bullseye AS build
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
# These settings are compiled into the JS bundle and also read by the event refresh below
ARG INFURA_KEY ALCHEMY_MAINNET_KEY ALCHEMY_POLYGON_KEY ALCHEMY_OPTIMISM_KEY \
    ALCHEMY_ARBITRUM_KEY ALCHEMY_GOERLI_KEY WC_BRIDGE OLD_STORE_NAME STORE_NAME APP_ENS_NAME EVENTS_RPC_URL
# release refreshes bundled mainnet event caches (so browsers only fetch blocks since the build), then generates
RUN yarn release

FROM docker.io/library/nginx:alpine
RUN rm /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
