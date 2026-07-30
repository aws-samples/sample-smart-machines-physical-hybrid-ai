# Contributing

Thank you for your interest in contributing to Smart Machines! We welcome bug reports, feature requests, and pull requests.

## How to Contribute

### Reporting Bugs

Open an issue describing:
- What you expected to happen
- What actually happened
- Steps to reproduce
- Your environment (OS, Node.js version, AWS region)

### Feature Requests

Open an issue with the `enhancement` label describing:
- The problem you're trying to solve
- Your proposed solution
- Any alternatives you considered

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes
4. Ensure CDK synthesizes without errors (`cd infra/cdk && npx cdk synth`)
5. Commit with a descriptive message (`git commit -m "feat: add widget support"`)
6. Push to your fork (`git push origin feature/my-feature`)
7. Open a Pull Request against `main`

### Development Setup

See [DEPLOYMENT.md](DEPLOYMENT.md) for full setup instructions. Quick start:

```bash
cd infra/cdk && npm install
npx cdk synth   # verify no errors
```

### Code Style

- TypeScript for CDK and Lambda handlers (esbuild bundled)
- Python 3.12 for Docker-based Lambdas
- React + Cloudscape Design System for the frontend
- Use inclusive language (see table below)

### Inclusive Language

| Don't use | Use instead |
|---|---|
| master | primary, main |
| slave | replica, secondary |
| whitelist | allowlist |
| blacklist | denylist |

## Security

If you discover a potential security issue, please do NOT open a public issue. Instead, email [aws-security@amazon.com](mailto:aws-security@amazon.com).

## License

By contributing, you agree that your contributions will be licensed under the MIT-0 License.
