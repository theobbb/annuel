FROM ghcr.io/theobbb/cms-pocketbase:v1 AS cms-integration

FROM alpine:3.23 AS download
ARG TARGETARCH
RUN apk add --no-cache ca-certificates curl unzip
WORKDIR /download
COPY pocketbase-version ./
RUN set -eu; \
    version="$(cat pocketbase-version)"; \
    curl --fail --silent --show-error --location --retry 2 \
      "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${version}/pocketbase_${version}_linux_${TARGETARCH}.zip" \
      --output pocketbase.zip; \
    unzip -q pocketbase.zip pocketbase; \
    chmod +x pocketbase; \
    test "$(./pocketbase --version)" = "pocketbase version $version"

FROM alpine:3.23
RUN apk add --no-cache ca-certificates \
    && addgroup -S -g 10001 pocketbase \
    && adduser -S -D -H -u 10001 -G pocketbase pocketbase \
    && mkdir -p /cms/pb_data \
    && chown pocketbase:pocketbase /cms/pb_data
WORKDIR /cms
COPY --from=download /download/pocketbase ./
COPY --from=cms-integration /pb_migrations/ ./pb_migrations/
COPY --from=cms-integration /pb_hooks/ ./pb_hooks/
COPY pb_migrations/ /tenant/pb_migrations/
COPY pb_hooks/ /tenant/pb_hooks/
RUN set -eu; \
    for dir in pb_migrations pb_hooks; do \
      for file in /tenant/"$dir"/*; do \
        [ -e "$file" ] || continue; \
        target="$dir/${file##*/}"; \
        if [ -e "$target" ]; then echo "Tenant file conflicts with CMS integration: $target" >&2; exit 1; fi; \
        cp -R "$file" "$target"; \
      done; \
    done
USER pocketbase
EXPOSE 8090
CMD ["./pocketbase", "serve", "--http=0.0.0.0:8090", "--dir=/cms/pb_data", "--migrationsDir=/cms/pb_migrations", "--hooksDir=/cms/pb_hooks", "--automigrate=false", "--hooksWatch=false"]
