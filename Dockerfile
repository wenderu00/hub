# Só serve o que o workflow já construiu em out/ (npm run build).
# Nada de Node na imagem final: nginx puro, poucos MB de RAM na VPS.
FROM nginx:stable-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY out/ /usr/share/nginx/html/
