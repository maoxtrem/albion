FROM nginx:1.27-alpine

LABEL org.opencontainers.image.title="OSP Albion Market Intelligence" \
      org.opencontainers.image.description="Aplicación estática de inteligencia comercial para Albion Online"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
COPY assets /usr/share/nginx/html/assets

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O - http://127.0.0.1/health | grep -q "ok"
