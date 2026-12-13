## Contributing to Freebuff Racing Game

Thank you for considering contributing! Here's how you can help:

### How to Contribute

1. **Report bugs** - Open an issue with a clear description and reproduction steps
2. **Submit fixes** - Fork the repo, fix the issue, and send a pull request
3. **Add features** - Follow the existing code patterns and add tests
4. **Improve documentation** - Update README, add comments, improve examples

### Development Setup

- Run `bun install` to install dependencies
- Run `bun tsc --noEmit` to verify typecheck passes
- Run `bun test tests/` to ensure all 80 tests pass
- Follow the existing patterns in `src/game/`, `src/ui/`, and `index.html`

### Code Style

- Keep functions focused and well-documented
- Preserve championship persistence logic in profile.ts
- Maintain the 7-city circuit configuration in index.html
- Follow the existing sound toggle, damage, and control mode patterns

### Pull Request Process

1. Open an issue for your proposed change
2. Fork the repo and create a feature branch
3. Make changes with clear commits
4. Ensure typecheck and tests still pass
5. Submit the pull request with a descriptive title and summary