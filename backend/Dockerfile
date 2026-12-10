# SHIELD backend — multi-stage Rust build.
# Context is the repo root (workspace), Dockerfile = backend/Dockerfile:
#   docker build -f backend/Dockerfile -t shield-backend .
# Final image runs on distroless cc so only the binary ships (<15MB).

FROM rust:slim-bookworm AS builder
WORKDIR /src
# No apt packages needed: reqwest uses rustls (§2.10), not native-tls.
COPY Cargo.toml Cargo.lock* rust-toolchain.toml ./
COPY backend backend
COPY edge edge
COPY ml-engine ml-engine
RUN cargo build --release -p shield-backend \
    && strip target/release/shield-backend

FROM gcr.io/distroless/cc-debian12:nonroot
COPY --from=builder /src/target/release/shield-backend /shield-backend
EXPOSE 3000
ENV PORT=3000
USER nonroot
ENTRYPOINT ["/shield-backend"]
