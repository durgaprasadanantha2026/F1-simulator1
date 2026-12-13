# Freebuff Racing Game

A browser-based racing game featuring 7 cities with championship progression, damage modeling, and sound controls.

## Project Overview

This game showcases racing across 7 famous cities:
- Monte Carlo
- Venice
- Milan
- Vegas
- Silverstone
- Tokyo
- Marina Bay

## Languages & Technologies

- **TypeScript** - Core game logic and type safety
- **HTML5** - Game canvas and user interface
- **CSS3** - Styling and responsive design
- **Bun** - JavaScript runtime and tooling

## Installation

1. Ensure [Bun](https://bun.sh/) is installed (version 1.4.2+ recommended)
2. Install dependencies:
   ```bash
   bun install
   ```
3. Run typecheck:
   ```bash
   bun tsc --noEmit
   ```
4. Run tests:
   ```bash
   bun test tests/
   ```
5. Start development:
   ```bash
   bun run dev
   ```

## Project Structure

- `src/game/profile.ts` - Profile and championship management (14 exported functions)
- `src/main.ts` - Game entry point and ApexGpApp bootstrap
- `src/ui/hud.ts` - Heads-up display logic
- `src/ui/overlays.ts` - Game overlay management
- `index.html` - Main HTML entry with game canvas and controls
- `tests/` - 80 passing tests across 7 test files

## Features

- 7 city circuits with unique configurations
- Championship persistence across city changes
- Damage system: 100% damage = DNF, minor damage requires pit stop
- Sound toggles for brake, crash, and engine
- Intro animation on game start
- Mobile controls: manual finger or tilt/steering wheel
- Season championship points tracking

## Contributing

Contributions are welcome! Please feel free to submit pull requests for:

- Bug fixes
- New features
- Test additions
- Documentation improvements

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Known Issues

- Build blocked by pre-existing `node_modules/picomatch`/`tinyglobby` nested resolution issue in the environment (not a code error)
- Typecheck and tests pass cleanly