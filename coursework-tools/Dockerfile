FROM ghcr.io/jdx/mise:2026.11.4-debian@sha256:7769fb680659f7730db5b9c0d245c00ba517dfec9c720f6679248cb32e124095 AS development

USER root
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates coreutils gawk gcc git iproute2 libc6-dev netcat-openbsd procps unzip \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /bin/bash coursework

WORKDIR /workspace/course
ENV MISE_DATA_DIR=/opt/coursework/mise \
    MISE_CACHE_DIR=/opt/coursework/cache \
    MISE_TRUSTED_CONFIG_PATHS=/workspace/course \
    PLAYWRIGHT_BROWSERS_PATH=/opt/coursework/browsers \
    COURSEWORK_LISTEN=0.0.0.0
COPY . .
RUN mise install && mise exec -- just bootstrap && mise exec -- just _browser-deps \
    && chmod -R a+rX /opt/coursework \
    && chown -R coursework:coursework /workspace/course \
    && rm -rf /var/lib/apt/lists/*

ENV HOME=/home/coursework MISE_CACHE_DIR=/home/coursework/.cache/mise PATH=/opt/coursework/mise/shims:$PATH
USER coursework
ENTRYPOINT ["mise", "exec", "--"]
CMD ["bash", "--noprofile", "--norc"]

FROM development AS vm-root
USER root
RUN case "$(dpkg --print-architecture)" in \
      amd64) kernel=linux-image-amd64 ;; \
      arm64) kernel=linux-image-arm64 ;; \
      *) exit 1 ;; \
    esac && apt-get update && apt-get install -y --no-install-recommends "$kernel" busybox-static cpio
RUN mkdir /vm && cp /boot/vmlinuz-* /vm/kernel \
    && printf '#!/bin/sh\n' > /init && cat .coursework-dev/guest-init >> /init && chmod 755 /init \
    && rm -rf /boot/* /usr/lib/modules /var/lib/apt/lists/* /opt/coursework/cache \
    && cd / && find / -xdev -mindepth 1 \
         \( -path /vm -o -path /proc -o -path /dev -o -path /sys \) -prune -o -printf '%P\0' \
       | sort -z | cpio --null -o -H newc | gzip -1 > /vm/initrd

FROM alpine@sha256:4b7ce07002c69e8f3d704a9c5d6fd3053be500b7f1c69fc0d80990c2ad8dd412 AS vm
RUN case "$(uname -m)" in x86_64|aarch64) apk add --no-cache "qemu-system-$(uname -m)" ;; *) exit 1 ;; esac
COPY --from=vm-root /vm /vm
COPY --chmod=0644 .coursework-dev/launch-vm.sh /vm/launch.sh
USER 65532:65532
ENTRYPOINT ["sh", "/vm/launch.sh"]

FROM development AS shell
