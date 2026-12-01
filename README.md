## Trustgrid API Docs

The existing reference is published at [apidocs.trustgrid.io](https://apidocs.trustgrid.io). The self-hosted reference runs separately at [trustgrid-api-docs.pages.dev](https://trustgrid-api-docs.pages.dev).

## Build and publish to Cloudflare Pages

Use Node.js 22.12 or later in the 22.x series and a Wrangler login with access to the Trustgrid Cloudflare account:

```sh
npm ci
npm run build
wrangler pages dev dist
```

To publish the build to the stable `pages.dev` URL, stop the local preview and run:

```sh
wrangler pages deploy dist --project-name=trustgrid-api-docs --branch=main
```

The Pages project uses Direct Upload; pushing to GitHub does not deploy it. Upload only `dist/`. Pages' single-page fallback serves the reference for direct operation links; keep the artifact free of a top-level `404.html` to retain that fallback. The build preserves `/_spec/index.yaml` and `/_bundle/index.{yaml,json}`. The reference does not send API requests or provide a mock server.

## Cut over `apidocs.trustgrid.io`

1. Add `apidocs.trustgrid.io` under **Custom domains** in the `trustgrid-api-docs` Pages project before changing DNS.
2. In Route 53, change the `apidocs.trustgrid.io` CNAME from `ssl.redocly.app` to `trustgrid-api-docs.pages.dev`.
3. Once Pages shows the domain as active, verify HTTPS, sidebar search, a bookmarked operation link, and `/_spec/index.yaml` on the custom hostname.

Keep the Redocly site and its domain configured during validation so the CNAME can be switched back if needed. The docs hostname does not change the API server at `https://api.trustgrid.io`.

## GitHub Actions workflow validation

Run `make actionlint` to validate all workflows under `.github/workflows`. The same check runs in pull-request CI and must pass before merging.
