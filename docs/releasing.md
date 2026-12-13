# Publishing @vizhub/udc

Publishing is a deliberate manual operation performed by an authorized maintainer from a local checkout. GitHub Actions validates changes but does not publish packages. A merge, tag push or workflow dispatch must not publish to npm. Never commit npm credentials or tokens.

1. Start from the intended release commit on the default branch, with a clean working tree. Confirm that CI has passed, that the package and lockfile versions match the intended release, and that the version is not already published (`npm view @vizhub/udc versions --json`).
2. Use a supported Node.js version and run `npm ci`, `npm run check` and `npm run example`. Inspect the package contents with `npm pack --dry-run`.
3. Authenticate locally to npm as an authorized maintainer (for example, `npm login`) and verify the account with `npm whoami`. Follow npm's authentication and multi-factor requirements; do not bypass them.
4. Run `npm publish --access public` manually from that verified checkout. The existing `prepublishOnly` (`npm run check`) and `prepack` (`npm run build`) lifecycle scripts remain in effect. If publishing fails, investigate before retrying.
5. Verify the exact released version with `npm view @vizhub/udc@<version> version dist.integrity` and install that version into an empty environment. Exercise the published artifact before upgrading consumers. Replace `<version>` with the actual release version.
6. Optionally create an annotated version tag on the published commit and push it to GitHub for traceability. Tags do not initiate publishing.

Do not overwrite or republish an existing npm version. Release tags should be immutable.
