FROM grafana/k6:1.8.2 AS performance
FROM mcr.microsoft.com/devcontainers/javascript-node:22-bookworm
COPY --from=performance /usr/bin/k6 /usr/local/bin/k6
