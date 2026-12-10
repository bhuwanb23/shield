# SHIELD

**Student Help for Intercepting Exploitation, Links & Deception**

> Intercept the threat. Guide the response. Protect every student.

## Workspace status

**Documentation intake only. Implementation has not started.**

The user is supplying project information. Do not start coding, scaffold an app, install dependencies, or run services until the user explicitly authorizes implementation. Creating and organizing documentation has been authorized.

## Workspace layout

```text
/home/user/
├── README.md                       # Workspace entry point and working boundaries
└── docs/
    ├── README.md                   # Documentation index and organization conventions
    ├── 01-product-definition.md     # Initial user-supplied product idea (all 12 sections)
    └── 02-revised-tech-stack.md     # Latest proposed stack and revised application layout
```

## Documentation

Start with the [documentation index](docs/README.md) or read the [initial product definition](docs/01-product-definition.md).

The product definition records proposed functionality, not built or verified capabilities. Its resource information, claims, dates, and technical assumptions remain as supplied pending review.

The [revised tech stack](docs/02-revised-tech-stack.md) is the latest proposed technical direction and supersedes the initial stack and application folder plan where they conflict: Rust/Axum backend on Fly.io, Rust/WASM Cloudflare edge and browser processing, and a strict TypeScript frontend and extension. Its claims and performance figures are supplied proposals, not verified guarantees. See the documentation index for revision relationships.

## Working conventions

- Keep project reference material in `docs/`.
- Preserve supplied information; do not silently replace source requirements with assumptions or corrections.
- Record subsequent material as separately numbered, descriptively named Markdown documents and update the index.
- Keep future decisions, proposed changes, and validation findings separate from original source material and clearly label their status.
- Do not create the planned application folder structure until implementation is authorized.
- Keep credentials, personal victim information, and sensitive evidence out of project documentation.
