FROM mcr.microsoft.com/playwright:v1.58.2-noble@sha256:6446946a1d9fd62d9ae501312a2d76a43ee688542b21622056a372959b65d63d
WORKDIR /work
COPY --chmod=0644 package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund \
    && install -d -o pwuser -g pwuser /work/artifacts \
    && chown pwuser:pwuser /work
COPY --chmod=0644 index.html biome.json playwright.config.ts vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json tsconfig.tests.json ./
COPY --chmod=0644 firestore.rules ./
COPY tests/ tests/
COPY scripts/ scripts/
COPY ops/firebase/ ops/firebase/
COPY src/ src/
RUN chmod -R a+rX /work/tests /work/scripts /work/ops /work/src
USER pwuser
ENV HOME=/tmp
CMD ["sh", "-c", "sh tests/verify-lifecycle.sh && npm run check && npm test && sh tests/deployment-build.sh && npx playwright test"]
