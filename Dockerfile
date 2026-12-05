# Só serve o que o workflow já construiu em out/ (npm run build).
# Nada de Node na imagem final: nginx puro, poucos MB de RAM na VPS.
FROM nginx:stable-alpine-slim
# Tira as páginas padrão da imagem (index.html e 50x.html): só o site fica servido.
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY out/ /usr/share/nginx/html/
