/**
 * 3D Car Racing Game
 * Built with Three.js and Cannon.js
 * 
 * Features:
 * - 3D car model with physics
 * - Track with checkpoints
 * - Collision detection
 * - Lap timing system
 * - Follow camera
 */

import './style.css';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

// ==================== GAME CONFIGURATION ====================
const CONFIG = {
  // Physics
  gravity: -20,
  carMass: 150,
  wheelFriction: 2,

  // Car dynamics
  maxSpeed: 120,
  acceleration: 60,
  brakeForce: 30,
  steeringSpeed: 0.04,
  maxSteeringAngle: 0.5,

  // Camera
  cameraDistance: 8,
  cameraHeight: 4,
  cameraLerpSpeed: 0.1,

  // Track
  trackWidth: 20,
  trackLength: 200,
  lapsToComplete: 3,

  // Visuals
  fogDensity: 0.015,
};

// ==================== GAME STATE ====================
const gameState = {
  currentLap: 1,
  lapStartTime: 0,
  currentLapTime: 0,
  bestLapTime: Infinity,
  checkpointsPassed: new Set(),
  totalCheckpoints: 4,
  raceStarted: false,
  cameraMode: 0, // 0: follow, 1: top-down
};

// ==================== INPUT HANDLER ====================
class InputHandler {
  constructor() {
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      reset: false,
      camera: false,
    };

    this.setupListeners();
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
  }

  handleKeyDown(e) {
    switch (e.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        this.keys.forward = true;
        break;
      case 's':
      case 'arrowdown':
        this.keys.backward = true;
        break;
      case 'a':
      case 'arrowleft':
        this.keys.left = true;
        break;
      case 'd':
      case 'arrowright':
        this.keys.right = true;
        break;
      case 'r':
        this.keys.reset = true;
        break;
      case 'c':
        if (!this.keys.camera) {
          this.keys.camera = true;
          gameState.cameraMode = (gameState.cameraMode + 1) % 2;
        }
        break;
    }
  }

  handleKeyUp(e) {
    switch (e.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        this.keys.forward = false;
        break;
      case 's':
      case 'arrowdown':
        this.keys.backward = false;
        break;
      case 'a':
      case 'arrowleft':
        this.keys.left = false;
        break;
      case 'd':
      case 'arrowright':
        this.keys.right = false;
        break;
      case 'r':
        this.keys.reset = false;
        break;
      case 'c':
        this.keys.camera = false;
        break;
    }
  }
}

// ==================== CAR CLASS ====================
class Car {
  constructor(scene, world, position = { x: 0, y: 2, z: 0 }, rotation = 0) {
    this.scene = scene;
    this.world = world;
    this.speed = 0;
    this.steering = 0;
    this.startPosition = position;
    this.startRotation = rotation;

    this.createCarMesh();
    this.createPhysicsBody(position, rotation);
  }

  createCarMesh() {
    // Car body
    const bodyGeometry = new THREE.BoxGeometry(2, 0.8, 4);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0066,
      metalness: 0.8,
      roughness: 0.2,
    });
    this.bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;

    // Car roof
    const roofGeometry = new THREE.BoxGeometry(1.6, 0.6, 2);
    const roofMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.6,
      roughness: 0.4,
    });
    const roofMesh = new THREE.Mesh(roofGeometry, roofMaterial);
    roofMesh.position.y = 0.7;
    roofMesh.position.z = -0.3;
    roofMesh.castShadow = true;
    this.bodyMesh.add(roofMesh);

    // Wheels
    const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x222222,
      metalness: 0.5,
      roughness: 0.7,
    });

    this.wheels = [];
    const wheelPositions = [
      { x: -1.1, y: -0.4, z: 1.3 },  // Front left
      { x: 1.1, y: -0.4, z: 1.3 },   // Front right
      { x: -1.1, y: -0.4, z: -1.3 }, // Rear left
      { x: 1.1, y: -0.4, z: -1.3 },  // Rear right
    ];

    wheelPositions.forEach((pos) => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(pos.x, pos.y, pos.z);
      wheel.castShadow = true;
      this.bodyMesh.add(wheel);
      this.wheels.push(wheel);
    });

    // Headlights
    const headlightGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const headlightMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 2,
    });

    [-0.6, 0.6].forEach((x) => {
      const headlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
      headlight.position.set(x, 0, 2.1);
      this.bodyMesh.add(headlight);

      // Headlight beam
      const light = new THREE.SpotLight(0x00ffff, 2, 30, Math.PI / 6, 0.5);
      light.position.set(x, 0, 2.1);
      light.target.position.set(x, -1, 10);
      this.bodyMesh.add(light);
      this.bodyMesh.add(light.target);
    });

    this.scene.add(this.bodyMesh);
  }

  createPhysicsBody(position, rotation) {
    // Car physics body
    const carShape = new CANNON.Box(new CANNON.Vec3(1, 0.4, 2));
    this.physicsBody = new CANNON.Body({
      mass: CONFIG.carMass,
      position: new CANNON.Vec3(position.x, position.y, position.z),
      shape: carShape,
      linearDamping: 0.05,
      angularDamping: 0.5,
      material: new CANNON.Material('car'), // Add material
    });

    // Apply initial rotation
    this.physicsBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), rotation);

    this.world.addBody(this.physicsBody);
  }

  update(input, deltaTime) {
    // Handle steering
    const targetSteering = input.left ? CONFIG.maxSteeringAngle :
      input.right ? -CONFIG.maxSteeringAngle : 0;
    this.steering += (targetSteering - this.steering) * CONFIG.steeringSpeed;

    // Get car's forward and right vectors
    const quaternion = this.physicsBody.quaternion;
    const forward = new CANNON.Vec3(0, 0, 1);
    quaternion.vmult(forward, forward);

    const right = new CANNON.Vec3(1, 0, 0);
    quaternion.vmult(right, right);

    // Calculate current speed
    const velocity = this.physicsBody.velocity;
    this.speed = velocity.dot(forward);

    // Apply acceleration/braking
    if (input.forward) {
      const force = forward.clone().scale(CONFIG.acceleration * CONFIG.carMass);
      this.physicsBody.applyForce(force, this.physicsBody.position);
      this.physicsBody.wakeUp();
    }

    if (input.backward) {
      const force = forward.clone().scale(-CONFIG.brakeForce * CONFIG.carMass);
      this.physicsBody.applyForce(force, this.physicsBody.position);
      this.physicsBody.wakeUp();
    }

    // Apply steering (only when moving)
    if (Math.abs(this.speed) > 1) {
      const torqueStrength = this.steering * Math.abs(this.speed) * 0.5;
      this.physicsBody.angularVelocity.y = torqueStrength;
    }

    // Apply friction
    const lateralVelocity = right.clone().scale(velocity.dot(right));
    const frictionForce = lateralVelocity.clone().scale(-CONFIG.wheelFriction * CONFIG.carMass);
    this.physicsBody.applyForce(frictionForce, this.physicsBody.position);

    // Speed limit
    if (velocity.length() > CONFIG.maxSpeed) {
      velocity.normalize();
      velocity.scale(CONFIG.maxSpeed, velocity);
      this.physicsBody.velocity.copy(velocity);
    }

    // Reset position
    if (input.reset) {
      this.resetPosition();
    }

    // Sync mesh with physics
    this.bodyMesh.position.copy(this.physicsBody.position);
    this.bodyMesh.quaternion.copy(this.physicsBody.quaternion);

    // Rotate wheels
    const wheelRotationSpeed = this.speed * deltaTime * 2;
    this.wheels.forEach((wheel, index) => {
      wheel.rotation.x += wheelRotationSpeed;
      // Steering for front wheels
      if (index < 2) {
        wheel.rotation.y = this.steering;
      }
    });
  }

  resetPosition() {
    this.physicsBody.position.set(this.startPosition.x, this.startPosition.y, this.startPosition.z);
    this.physicsBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), this.startRotation);
    this.physicsBody.velocity.set(0, 0, 0);
    this.physicsBody.angularVelocity.set(0, 0, 0);
    this.speed = 0;
    this.steering = 0;
  }

  getPosition() {
    return this.physicsBody.position;
  }

  getSpeed() {
    return Math.abs(this.speed);
  }
}

// ==================== TRACK BUILDER ====================
class TrackBuilder {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.checkpoints = [];

    this.buildTrack();
    this.buildEnvironment();
  }

  buildTrack() {
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(300, 300);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a3a1a,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Ground physics
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({
      mass: 0,
      shape: groundShape,
      material: new CANNON.Material('ground'), // Add material
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);

    // Oval track
    this.buildOvalTrack();
  }

  buildOvalTrack() {
    const trackMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.8,
    });

    // Straight sections
    const straightLength = 80;
    const trackWidth = CONFIG.trackWidth;

    // Bottom straight
    this.createTrackSection(0, 0.01, -30, straightLength, trackWidth, trackMaterial);

    // Top straight
    this.createTrackSection(0, 0.01, 30, straightLength, trackWidth, trackMaterial);

    // Curves
    this.createCurvedSection(40, 0.01, 0, 30, trackWidth, trackMaterial, Math.PI, 0);
    this.createCurvedSection(-40, 0.01, 0, 30, trackWidth, trackMaterial, 0, Math.PI);

    // Track boundaries (walls)
    this.createTrackBoundaries();

    // Checkpoints
    this.createCheckpoints();
  }

  createTrackSection(x, y, z, length, width, material) {
    const geometry = new THREE.BoxGeometry(length, 0.1, width);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  createCurvedSection(centerX, y, centerZ, radius, width, material, startAngle, endAngle) {
    const segments = 20;
    const angleStep = (endAngle - startAngle) / segments;

    for (let i = 0; i < segments; i++) {
      const angle = startAngle + angleStep * i;
      const x = centerX + Math.cos(angle) * radius;
      const z = centerZ + Math.sin(angle) * radius;

      const geometry = new THREE.BoxGeometry(8, 0.1, width);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.y = angle + Math.PI / 2;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  createTrackBoundaries() {
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xff3366,
      emissive: 0xff0033,
      emissiveIntensity: 0.3,
      metalness: 0.5,
    });

    const wallHeight = 2;
    const wallThickness = 0.5;

    // Store walls for collision detection
    this.walls = [];

    // Inner and outer boundaries
    const boundaries = [
      // Bottom straight - outer
      { x: 0, z: -30 - CONFIG.trackWidth / 2 - wallThickness / 2, length: 80, rotation: 0 },
      // Bottom straight - inner
      { x: 0, z: -30 + CONFIG.trackWidth / 2 + wallThickness / 2, length: 80, rotation: 0 },
      // Top straight - outer
      { x: 0, z: 30 + CONFIG.trackWidth / 2 + wallThickness / 2, length: 80, rotation: 0 },
      // Top straight - inner
      { x: 0, z: 30 - CONFIG.trackWidth / 2 - wallThickness / 2, length: 80, rotation: 0 },
    ];

    boundaries.forEach((wall) => {
      const geometry = new THREE.BoxGeometry(wall.length, wallHeight, wallThickness);
      const mesh = new THREE.Mesh(geometry, wallMaterial);
      mesh.position.set(wall.x, wallHeight / 2, wall.z);
      mesh.rotation.y = wall.rotation;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Physics
      const shape = new CANNON.Box(new CANNON.Vec3(wall.length / 2, wallHeight / 2, wallThickness / 2));
      const body = new CANNON.Body({
        mass: 0,
        shape: shape,
        position: new CANNON.Vec3(wall.x, wallHeight / 2, wall.z),
      });
      body.quaternion.setFromEuler(0, wall.rotation, 0);
      this.world.addBody(body);
      this.walls.push({ mesh, body });
    });

    // Curved walls
    this.createCurvedWalls(40, 0, 30, wallHeight, wallThickness, wallMaterial, Math.PI, 0);
    this.createCurvedWalls(-40, 0, 30, wallHeight, wallThickness, wallMaterial, 0, Math.PI);
  }

  createCurvedWalls(centerX, centerZ, radius, height, thickness, material, startAngle, endAngle) {
    const segments = 16;
    const angleStep = (endAngle - startAngle) / segments;

    // Outer wall
    for (let i = 0; i < segments; i++) {
      const angle = startAngle + angleStep * i;
      const outerRadius = radius + CONFIG.trackWidth / 2;
      const x = centerX + Math.cos(angle) * outerRadius;
      const z = centerZ + Math.sin(angle) * outerRadius;

      const geometry = new THREE.BoxGeometry(6, height, thickness);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, height / 2, z);
      mesh.rotation.y = angle + Math.PI / 2;
      mesh.castShadow = true;
      this.scene.add(mesh);

      // Physics
      const shape = new CANNON.Box(new CANNON.Vec3(3, height / 2, thickness / 2));
      const body = new CANNON.Body({
        mass: 0,
        shape: shape,
        position: new CANNON.Vec3(x, height / 2, z),
      });
      body.quaternion.setFromEuler(0, angle + Math.PI / 2, 0);
      this.world.addBody(body);
      this.walls.push({ mesh, body });
    }

    // Inner wall
    for (let i = 0; i < segments; i++) {
      const angle = startAngle + angleStep * i;
      const innerRadius = radius - CONFIG.trackWidth / 2;
      const x = centerX + Math.cos(angle) * innerRadius;
      const z = centerZ + Math.sin(angle) * innerRadius;

      const geometry = new THREE.BoxGeometry(6, height, thickness);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, height / 2, z);
      mesh.rotation.y = angle + Math.PI / 2;
      mesh.castShadow = true;
      this.scene.add(mesh);

      // Physics
      const shape = new CANNON.Box(new CANNON.Vec3(3, height / 2, thickness / 2));
      const body = new CANNON.Body({
        mass: 0,
        shape: shape,
        position: new CANNON.Vec3(x, height / 2, z),
      });
      body.quaternion.setFromEuler(0, angle + Math.PI / 2, 0);
      this.world.addBody(body);
      this.walls.push({ mesh, body });
    }
  }

  createCheckpoints() {
    const checkpointMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.3,
      emissive: 0x00ff00,
      emissiveIntensity: 0.5,
    });

    const checkpointPositions = [
      { x: 0, z: -30, id: 0 },    // Start/Finish
      { x: 40, z: 0, id: 1 },     // Right curve
      { x: 0, z: 30, id: 2 },     // Top straight
      { x: -40, z: 0, id: 3 },    // Left curve
    ];

    checkpointPositions.forEach((pos) => {
      const geometry = new THREE.BoxGeometry(CONFIG.trackWidth, 5, 1);
      const mesh = new THREE.Mesh(geometry, checkpointMaterial);
      mesh.position.set(pos.x, 2.5, pos.z);
      this.scene.add(mesh);

      this.checkpoints.push({
        id: pos.id,
        mesh: mesh,
        position: new THREE.Vector3(pos.x, 0, pos.z),
        passed: false,
      });
    });
  }

  buildEnvironment() {
    // Buildings
    const buildingMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.3,
      roughness: 0.7,
    });

    const buildingPositions = [
      { x: -60, z: -50, w: 15, h: 25, d: 15 },
      { x: -70, z: 0, w: 12, h: 30, d: 12 },
      { x: -60, z: 50, w: 18, h: 20, d: 18 },
      { x: 60, z: -50, w: 20, h: 22, d: 12 },
      { x: 70, z: 0, w: 14, h: 28, d: 14 },
      { x: 60, z: 50, w: 16, h: 24, d: 16 },
    ];

    buildingPositions.forEach((pos) => {
      const geometry = new THREE.BoxGeometry(pos.w, pos.h, pos.d);
      const building = new THREE.Mesh(geometry, buildingMaterial);
      building.position.set(pos.x, pos.h / 2, pos.z);
      building.castShadow = true;
      building.receiveShadow = true;
      this.scene.add(building);

      // Building lights
      const windowMaterial = new THREE.MeshStandardMaterial({
        color: 0xffff00,
        emissive: 0xffff00,
        emissiveIntensity: 1,
      });

      // Random windows
      for (let i = 0; i < 5; i++) {
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.5, 0.1),
          windowMaterial
        );
        window.position.set(
          (Math.random() - 0.5) * pos.w * 0.8,
          Math.random() * pos.h - pos.h / 2,
          pos.d / 2 + 0.1
        );
        building.add(window);
      }
    });

    // Trees/obstacles
    const treeMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a5f0a,
    });

    for (let i = 0; i < 30; i++) {
      const angle = (Math.PI * 2 * i) / 30;
      const radius = 70 + Math.random() * 20;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const treeGeometry = new THREE.ConeGeometry(2, 6, 8);
      const tree = new THREE.Mesh(treeGeometry, treeMaterial);
      tree.position.set(x, 3, z);
      tree.castShadow = true;
      this.scene.add(tree);
    }
  }

  checkCheckpoints(carPosition) {
    this.checkpoints.forEach((checkpoint) => {
      const distance = carPosition.distanceTo(checkpoint.position);

      if (distance < 15 && !checkpoint.passed) {
        checkpoint.passed = true;
        gameState.checkpointsPassed.add(checkpoint.id);

        // Flash checkpoint
        checkpoint.mesh.material.emissiveIntensity = 2;
        setTimeout(() => {
          checkpoint.mesh.material.emissiveIntensity = 0.5;
        }, 200);

        // Check if lap completed
        if (checkpoint.id === 0 && gameState.checkpointsPassed.size === gameState.totalCheckpoints) {
          this.completeLap();
        }
      }

      // Reset checkpoint if car moves away
      if (distance > 20 && checkpoint.passed) {
        checkpoint.passed = false;
      }
    });
  }

  completeLap() {
    if (!gameState.raceStarted) {
      gameState.raceStarted = true;
      gameState.lapStartTime = performance.now();
      return;
    }

    const lapTime = performance.now() - gameState.lapStartTime;

    if (lapTime < gameState.bestLapTime) {
      gameState.bestLapTime = lapTime;
    }

    gameState.currentLap++;
    gameState.checkpointsPassed.clear();
    gameState.lapStartTime = performance.now();

    // Reset all checkpoints
    this.checkpoints.forEach((cp) => {
      cp.passed = false;
    });
  }
}

// ==================== CAMERA CONTROLLER ====================
class CameraController {
  constructor(camera, target) {
    this.camera = camera;
    this.target = target;
    this.currentPosition = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();
  }

  update() {
    const carPosition = this.target.getPosition();
    const carQuaternion = this.target.physicsBody.quaternion;

    if (gameState.cameraMode === 0) {
      // Follow camera
      const backward = new CANNON.Vec3(0, 0, -1);
      carQuaternion.vmult(backward, backward);

      const targetPosition = new THREE.Vector3(
        carPosition.x + backward.x * CONFIG.cameraDistance,
        carPosition.y + CONFIG.cameraHeight,
        carPosition.z + backward.z * CONFIG.cameraDistance
      );

      const targetLookAt = new THREE.Vector3(
        carPosition.x,
        carPosition.y + 1,
        carPosition.z
      );

      this.currentPosition.lerp(targetPosition, CONFIG.cameraLerpSpeed);
      this.currentLookAt.lerp(targetLookAt, CONFIG.cameraLerpSpeed);

      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);
    } else {
      // Top-down camera
      const targetPosition = new THREE.Vector3(
        carPosition.x,
        carPosition.y + 30,
        carPosition.z + 10
      );

      const targetLookAt = new THREE.Vector3(
        carPosition.x,
        carPosition.y,
        carPosition.z
      );

      this.currentPosition.lerp(targetPosition, CONFIG.cameraLerpSpeed);
      this.currentLookAt.lerp(targetLookAt, CONFIG.cameraLerpSpeed);

      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);
    }
  }
}

// ==================== UI MANAGER ====================
class UIManager {
  constructor() {
    this.speedValue = document.getElementById('speed-value');
    this.lapTime = document.getElementById('lap-time');
    this.lapCount = document.getElementById('lap-count');
    this.bestTime = document.getElementById('best-time');
    this.debugInput = document.getElementById('debug-input');
    this.debugPhysics = document.getElementById('debug-physics');
  }

  update(car, input) {
    // Update speed (convert to km/h)
    const speed = Math.round(car.getSpeed() * 3.6);
    this.speedValue.textContent = speed;

    // Update lap time
    if (gameState.raceStarted) {
      gameState.currentLapTime = performance.now() - gameState.lapStartTime;
      this.lapTime.textContent = this.formatTime(gameState.currentLapTime);
    }

    // Update lap count
    this.lapCount.textContent = `${gameState.currentLap}/${CONFIG.lapsToComplete}`;

    // Update best time
    if (gameState.bestLapTime < Infinity) {
      this.bestTime.textContent = this.formatTime(gameState.bestLapTime);
    }

    // Update Debug Info
    if (this.debugInput && input) {
      const activeKeys = [];
      if (input.forward) activeKeys.push('FWD');
      if (input.backward) activeKeys.push('BWD');
      if (input.left) activeKeys.push('LFT');
      if (input.right) activeKeys.push('RGT');
      this.debugInput.textContent = `Input: ${activeKeys.join(' ') || 'None'}`;
    }

    if (this.debugPhysics) {
      const pos = car.getPosition();
      this.debugPhysics.textContent = `Pos: ${pos.x.toFixed(1)}, ${pos.z.toFixed(1)} | Spd: ${speed}`;
    }
  }

  formatTime(ms) {
    const totalSeconds = ms / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const tenths = Math.floor((totalSeconds % 1) * 10);

    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
  }
}

// ==================== MAIN GAME CLASS ====================
class Game {
  constructor() {
    this.initScene();
    this.initPhysics();
    this.initLights();
    this.initGame();
    this.initUI();

    this.animate();
  }

  initScene() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a1a);
    this.scene.fog = new THREE.Fog(0x0a0a1a, 50, 200);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 10, -20);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Clear existing canvas (fix for HMR)
    const app = document.getElementById('app');
    while (app.firstChild) {
      app.removeChild(app.firstChild);
    }
    app.appendChild(this.renderer.domElement);

    // Handle window resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  initPhysics() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, CONFIG.gravity, 0),
    });

    this.world.broadphase = new CANNON.NaiveBroadphase();
    this.world.solver.iterations = 10;

    // Physics materials
    const carMaterial = new CANNON.Material('car');
    const groundMaterial = new CANNON.Material('ground');

    // Low friction between car and ground (we handle friction manually)
    const carGroundContact = new CANNON.ContactMaterial(carMaterial, groundMaterial, {
      friction: 0.0,
      restitution: 0.1,
    });
    this.world.addContactMaterial(carGroundContact);
  }

  initLights() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
    this.scene.add(ambientLight);

    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.camera.near = 0.1;
    directionalLight.shadow.camera.far = 200;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);

    // Hemisphere light
    const hemisphereLight = new THREE.HemisphereLight(0x8080ff, 0x404040, 0.5);
    this.scene.add(hemisphereLight);

    // Point lights around track
    const pointLightPositions = [
      { x: 40, z: 0 },
      { x: -40, z: 0 },
      { x: 0, z: 30 },
      { x: 0, z: -30 },
    ];

    pointLightPositions.forEach((pos) => {
      const light = new THREE.PointLight(0xff00ff, 2, 50);
      light.position.set(pos.x, 10, pos.z);
      this.scene.add(light);
    });
  }

  initGame() {
    // Input handler
    this.input = new InputHandler();

    // Track
    this.track = new TrackBuilder(this.scene, this.world);

    // Car
    // Car - Start facing East (PI/2)
    this.car = new Car(this.scene, this.world, { x: 0, y: 2, z: -30 }, Math.PI / 2);

    // Camera controller
    this.cameraController = new CameraController(this.camera, this.car);
  }

  initUI() {
    this.ui = new UIManager();
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const deltaTime = 1 / 60; // Fixed timestep

    // Update physics
    this.world.step(deltaTime);

    // Update car
    this.car.update(this.input.keys, deltaTime);

    // Update camera
    this.cameraController.update();

    // Check checkpoints
    const carPos = new THREE.Vector3(
      this.car.getPosition().x,
      0,
      this.car.getPosition().z
    );
    this.track.checkCheckpoints(carPos);

    // Update UI
    this.ui.update(this.car, this.input.keys);

    // Render
    this.renderer.render(this.scene, this.camera);
  }
}

// ==================== START GAME ====================
window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
