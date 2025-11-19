# 🏎️ 3D Car Racing Game

A stunning 3D car racing game built with **Three.js** and **Cannon.js** physics engine.

![Game Preview](./preview.png)

## ✨ Features

### 🎮 Gameplay
- **Realistic car physics** with acceleration, braking, and steering
- **Oval race track** with challenging curves
- **Lap timing system** with checkpoint detection
- **3-lap race** with best lap time tracking
- **Collision detection** with track boundaries
- **Speed indicator** in km/h
- **Multiple camera modes** (follow camera and top-down view)

### 🎨 Visual Excellence
- **Modern cyberpunk aesthetic** with neon colors and glowing effects
- **3D environment** with buildings, trees, and obstacles
- **Dynamic lighting** with headlights, spotlights, and ambient lighting
- **Real-time shadows** for enhanced depth
- **Particle effects** and smooth animations
- **Glassmorphism UI** with gradient text and hover effects

### 🚗 Car Features
- Custom 3D car model with body, roof, and wheels
- Functional headlights with spotlight beams
- Wheel rotation and steering animations
- Physics-based movement with friction and damping

### 🏁 Track Features
- Oval racing circuit with straights and curves
- Glowing track boundaries (collision walls)
- 4 checkpoints for lap detection
- Start/finish line
- Decorative environment (buildings, trees)

## 🎯 Controls

| Key | Action |
|-----|--------|
| **W** or **↑** | Accelerate forward |
| **S** or **↓** | Brake / Reverse |
| **A** or **←** | Steer left |
| **D** or **→** | Steer right |
| **R** | Reset car position |
| **C** | Change camera mode |

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository** (or extract the files)
   ```bash
   cd car-game
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   - Navigate to `http://localhost:5173/`
   - The game will start automatically!

### Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` folder.

## 📁 Project Structure

```
car-game/
├── index.html          # Main HTML file with UI overlay
├── src/
│   ├── main.js         # Game logic and Three.js setup
│   └── style.css       # Modern UI styling
├── assets/             # Assets folder (for future additions)
├── package.json        # Dependencies and scripts
└── README.md          # This file
```

## 🏗️ Architecture

### Main Components

1. **Game Class**
   - Initializes scene, renderer, physics
   - Main game loop
   - Coordinates all systems

2. **Car Class**
   - 3D car model creation
   - Physics body with Cannon.js
   - Input handling and movement
   - Wheel animations

3. **TrackBuilder Class**
   - Creates oval racing track
   - Builds environment (buildings, trees)
   - Manages checkpoints
   - Handles lap completion

4. **CameraController Class**
   - Follow camera behind car
   - Top-down camera view
   - Smooth camera transitions

5. **UIManager Class**
   - Updates speed display
   - Tracks lap times
   - Formats time display
   - Shows race progress

6. **InputHandler Class**
   - Keyboard input management
   - Key state tracking

## 🎨 Technologies Used

- **[Three.js](https://threejs.org/)** - 3D graphics library
- **[Cannon.js](https://github.com/pmndrs/cannon-es)** - Physics engine
- **[Vite](https://vitejs.dev/)** - Build tool and dev server
- **Vanilla JavaScript** - No framework needed!
- **Modern CSS** - Glassmorphism, gradients, animations

## 🎯 Game Mechanics

### Physics System
- Gravity: -20 m/s²
- Car mass: 150 kg
- Friction coefficient: 5
- Max speed: 120 km/h (simulated)

### Lap System
- **4 checkpoints** must be passed in order
- Lap completes when returning to start/finish after passing all checkpoints
- Best lap time is saved
- Current lap counter (out of 3 laps)

### Collision Detection
- Track boundaries (walls) stop the car
- Physics-based collision response
- Wall material provides bounce-back effect

## 🎨 Visual Design

### Color Palette
- **Primary Cyan**: `hsl(180, 100%, 50%)` - UI accents, car highlights
- **Primary Magenta**: `hsl(320, 100%, 50%)` - Track walls, secondary accents
- **Accent Yellow**: `hsl(50, 100%, 60%)` - Building lights
- **Dark Background**: `hsl(240, 20%, 8%)` - Scene background
- **Dark Panel**: `hsl(240, 15%, 12%)` - UI panels

### Typography
- **Orbitron** - Display font for values and headings
- **Rajdhani** - Body font for labels and text

## 🔧 Configuration

You can customize the game by editing the `CONFIG` object in `src/main.js`:

```javascript
const CONFIG = {
  // Physics
  gravity: -20,
  carMass: 150,
  wheelFriction: 5,
  
  // Car dynamics
  maxSpeed: 120,
  acceleration: 25,
  brakeForce: 15,
  steeringSpeed: 0.04,
  maxSteeringAngle: 0.5,
  
  // Camera
  cameraDistance: 8,
  cameraHeight: 4,
  cameraLerpSpeed: 0.1,
  
  // Track
  trackWidth: 20,
  lapsToComplete: 3,
};
```

## 🚀 Future Enhancements

Potential features to add:
- [ ] Multiple car models to choose from
- [ ] Different track layouts
- [ ] Power-ups and boost pads
- [ ] AI opponent cars
- [ ] Multiplayer support
- [ ] Sound effects and music
- [ ] Mobile touch controls
- [ ] Leaderboard system
- [ ] Car customization (colors, upgrades)
- [ ] Weather effects (rain, fog)

## 📝 Code Quality

- ✅ **Modular architecture** - Clean class-based design
- ✅ **Well-commented** - Detailed inline documentation
- ✅ **Organized structure** - Logical file organization
- ✅ **Modern ES6+** - Arrow functions, classes, modules
- ✅ **Performance optimized** - Fixed timestep, efficient rendering

## 🎓 Learning Resources

If you want to learn more about the technologies used:

- [Three.js Documentation](https://threejs.org/docs/)
- [Cannon.js Examples](https://pmndrs.github.io/cannon-es/)
- [WebGL Fundamentals](https://webglfundamentals.org/)
- [Game Physics](https://gafferongames.com/post/integration_basics/)

## 📄 License

This project is free to use for learning and personal projects.

## 🙏 Credits

Built with passion using Three.js and Cannon.js.
Designed for maximum visual impact and smooth gameplay.

---

**Enjoy racing! 🏁**
