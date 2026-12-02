FROM public.ecr.aws/amazonlinux/amazonlinux:2023-minimal@sha256:def78a1e7b7c3dc3e6a840ec5b70c94dddcb97099117ae1ba34dc7a39b8ba61d

# AWS Emulator 1.0.1016-1. The CDN may ignore versionId and serve latest;
# the SHA-256 check must reject any other release before installation.
RUN set -eu; \
    arch=$(uname -m); \
    case "$arch" in \
      x86_64) version=Lcd1Anb1rBv.x4P67.1RZQzmZSidjCaf; sha=28a7e0650ede2a7e7b8614dbd60e584244e7a42a0b4287bf0b2c6c67398e815c ;; \
      aarch64) version=IG_hOGMRm3JwCgqZgyu2dBzWlLYGZZxR; sha=1ef8b6cc58594b12462b53b2cc729a26ee4b0e92b824b520ab42a20adf23ae5f ;; \
      *) exit 1 ;; \
    esac; \
    curl -fsSL "https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-$arch.rpm?versionId=$version" -o /tmp/emulator.rpm; \
    echo "$sha  /tmp/emulator.rpm" | sha256sum -c -; \
    rpm -i /tmp/emulator.rpm; \
    rm /tmp/emulator.rpm; \
    microdnf install -y --setopt=install_weak_deps=0 awscli-2-2.38.0-1.amzn2023.0.1 python3; \
    microdnf clean all

COPY emulator-session.sh /usr/local/bin/emulator-session
COPY network-lab.py /usr/local/bin/network-lab
COPY --chmod=0644 user-data.yaml /opt/b3-user-data.yaml
RUN chmod 0755 /usr/local/bin/emulator-session /usr/local/bin/network-lab
USER 1000:1000
ENTRYPOINT ["/usr/local/bin/emulator-session"]
