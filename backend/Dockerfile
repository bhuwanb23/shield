# SHIELD backend — multi-stage Rust build.
# Context is the repo root (workspace), Dockerfile = backend/Dockerfile:
#   docker build -f backend/Dockerfile -t shield-backend .
# Final image runs on distroless cc so only the binary ships (<15MB).

FROM rust:1.82-slim-bookworm AS builder
WORKDIR /src
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config \
    && rm -rf /var/lib/apt/lists/*
COPY Cargo.toml Cargo.lock* rust-toolchain.toml ./
COPY backend backend
COPY edge edge
COPY ml-engine ml-engine
RUN cargo build --release -p shield-backend \
    && strip target/release/shield-backend

FROM gcr.io/distroless/cc-debian12:nonroot
COPY --from=builder /src/target/release/shield-backend /shield-backend
EXPOSE 8080
ENV PORT=8080
USER nonroot
ENTRYPOINT ["/shield-backend"]
