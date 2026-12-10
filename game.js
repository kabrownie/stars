import * as THREE from "three";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050909);
scene.fog = new THREE.FogExp2(0x050909, 0.018);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 300);
camera.position.set(0, 3, 22);
camera.lookAt(0, -3.5, -12);

scene.add(new THREE.HemisphereLight(0xaadfff, 0x07100e, 1.7));
const keyLight = new THREE.DirectionalLight(0xc5fff5, 2.2);
keyLight.position.set(-8, 12, 10);
scene.add(keyLight);

const starGeo = new THREE.BufferGeometry();
const starCount = 1500;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 180;
  starPositions[i * 3 + 1] = (Math.random() - 0.5) * 100;
  starPositions[i * 3 + 2] = -80 - Math.random() * 180;
}
starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
  color: 0xb9ddd7, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.82
}));
scene.add(stars);

function makeShip() {
  const group = new THREE.Group();
  const fuselage = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 2.8, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xd8e6e2, metalness: 0.55, roughness: 0.28 })
  );
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.1;
  group.add(fuselage);

  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.10, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x83aaa4, metalness: 0.62, roughness: 0.32 })
  );
  wings.position.z = 0.15;
  wings.rotation.x = 0.02;
  group.add(wings);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.08, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x718d89, metalness: 0.65, roughness: 0.35 })
  );
  tail.position.z = 1.25;
  group.add(tail);

  const rudder = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.85, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x718d89, metalness: 0.65, roughness: 0.35 })
  );
  rudder.position.set(0, 0.35, 1.2);
  group.add(rudder);

  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 10),
    new THREE.MeshStandardMaterial({ color: 0x65b8aa, emissive: 0x1b3f39, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.12 })
  );
  cockpit.scale.set(1, 0.55, 1.2);
  cockpit.position.set(0, 0.32, -0.65);
  group.add(cockpit);

  for (const x of [-1.05, 1.05]) {
    const engine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x526a67, metalness: 0.7, roughness: 0.25 })
    );
    engine.rotation.x = Math.PI / 2;
    engine.position.set(x, -0.04, 0.55);
    group.add(engine);
  }

  group.position.set(0, -4.5, 10);
  group.scale.setScalar(1.35);
  return group;
}
const ship = makeShip();
scene.add(ship);

const ringGroup = new THREE.Group();
for (let i = 0; i < 14; i++) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(8 + i * 4.2, 8.025 + i * 4.2, 96),
    new THREE.MeshBasicMaterial({ color: 0x29433f, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  ring.position.z = -58 - i * 5;
  ringGroup.add(ring);
}
scene.add(ringGroup);

const collectibles = [];
const hazards = [];
const pulses = [];
let score = 0;
let lives = 2;
let sector = 1;
let collected = 0;
let targetCollected = 12;
let playing = false;
let speed = 0.18;
let muted = false;
let targetX = 0;
let flightDistance = 0;
let formationTimer = 0;
let targetY = -4.5;

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const livesEls = [...document.querySelectorAll("#lives span")];
const objectiveText = document.getElementById("objectiveText");

function makeStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.48 : 0.19;
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
  }
  shape.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0x9ee8d7, emissive: 0x3c9b88, emissiveIntensity: 1.8, metalness: 0.2, roughness: 0.2 })
  );
  star.rotation.z = Math.random() * 0.5;
  star.scale.setScalar(0.75 + Math.random() * 0.45);
  return star;
}

function spawnCollectible() {
  const star = makeStar();
  star.position.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 5 - 1, -40);
  scene.add(star);
  collectibles.push(star);
}

function spawnHazard() {
  const hazard = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.75 + Math.random() * 0.8, 1),
    new THREE.MeshStandardMaterial({ color: 0x26302f, metalness: 0.72, roughness: 0.48 })
  );
  hazard.position.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 7 - 1, -45);
  hazard.userData.spin = new THREE.Vector3(Math.random(), Math.random(), Math.random());
  scene.add(hazard);
  hazards.push(hazard);
}

function makePulse() {
  const pulse = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.025, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xbaffef, transparent: true, opacity: 0.9 })
  );
  pulse.position.copy(ship.position);
  pulse.position.z -= 0.5;
  scene.add(pulse);
  pulses.push({ mesh: pulse, life: 1 });
  return pulse;
}

function playTone(freq, duration = 0.08) {
  if (muted) return;
  try {
    const ctx = playTone.ctx || (playTone.ctx = new AudioContext());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (_) {}
}

function resetGame() {
  score = 0;
  lives = 2;
  sector = 1;
  collected = 0;
  targetCollected = 12;
  speed = 0.18;
  targetX = 0;
  flightDistance = 0;
  formationTimer = 0;
  targetY = -4.5;
  ship.position.set(0, -4.5, 10);
  ship.scale.setScalar(1.35);
  [...collectibles, ...hazards].forEach(item => scene.remove(item));
  collectibles.length = 0;
  hazards.length = 0;
  updateHud();
}

function updateHud() {
  scoreEl.textContent = String(score).padStart(6, "0");
  levelEl.textContent = String(sector).padStart(2, "0");
  objectiveText.textContent = "Avoid incoming stars";
  livesEls.forEach((el, i) => el.classList.toggle("empty", i >= lives));
}

function startGame() {
  resetGame();
  playing = true;
  document.getElementById("startScreen").classList.remove("visible");
  document.getElementById("gameOver").classList.remove("visible");
  playTone(220, 0.18);
}

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", startGame);
document.getElementById("soundButton").addEventListener("click", e => {
  muted = !muted;
  e.currentTarget.classList.toggle("muted", muted);
});

const keys = {};
addEventListener("keydown", e => {
  keys[e.code] = true;
  if (e.code === "Space" && playing) {
    e.preventDefault();
    makePulse();
    playTone(130, 0.16);
  }
});
addEventListener("keyup", e => keys[e.code] = false);

canvas.addEventListener("pointermove", e => {
  if (!playing) return;
  targetX = ((e.clientX / innerWidth) * 2 - 1) * 9;
  targetY = ((1 - e.clientY / innerHeight) * 2 - 1) * 5 - 1;
});
canvas.addEventListener("pointerdown", e => {
  if (!playing) return;
  makePulse();
  playTone(130, 0.16);
});

function endGame() {
  playing = false;
  document.getElementById("finalScore").textContent = String(score).padStart(6, "0");
  document.getElementById("gameOver").classList.add("visible");
}

let spawnStarTimer = 0;
let spawnHazardTimer = 0;
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.035);
  const time = clock.elapsedTime;

  stars.position.z += playing ? speed * 0.4 : 0.015;
  if (stars.position.z > 45) stars.position.z = 0;
  ringGroup.children.forEach(ring => {
    ring.position.z += playing ? speed : 0.005;
    if (ring.position.z > 20) ring.position.z -= 95;
  });

  if (playing) {
    flightDistance += delta * 42 * (1 + sector * 0.08);
    const nextSector = Math.floor(flightDistance / 900) + 1;
    if (nextSector !== sector) {
      sector = nextSector;
      speed = 0.18 + (sector - 1) * 0.055;
      const flash = document.getElementById("sectorFlash");
      flash.textContent = `SECTOR ${String(sector).padStart(2, "0")}`;
      flash.classList.remove("animate");
      void flash.offsetWidth;
      flash.classList.add("animate");
      playTone(660, 0.3);
      updateHud();
    }
    score = Math.floor(flightDistance);
    updateHud();

    if (keys.ArrowLeft || keys.KeyA) targetX -= 0.22;
    if (keys.ArrowRight || keys.KeyD) targetX += 0.22;
    if (keys.ArrowUp || keys.KeyW) targetY += 0.20;
    if (keys.ArrowDown || keys.KeyS) targetY -= 0.20;
    targetX = THREE.MathUtils.clamp(targetX, -9, 9);
    targetY = THREE.MathUtils.clamp(targetY, -7, 4);
    ship.position.x = THREE.MathUtils.lerp(ship.position.x, targetX, 0.09);
    ship.position.y = THREE.MathUtils.lerp(ship.position.y, targetY, 0.11);
    ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -(ship.position.x - targetX) * 0.02, 0.1);

    spawnStarTimer += delta;
    spawnHazardTimer += delta;
    if (spawnStarTimer > Math.max(0.28, 0.72 - sector * 0.045)) {
      spawnStarTimer = 0;
      spawnHazard();
      if (sector >= 2 && Math.random() > 0.42) spawnHazard();
      if (sector >= 4 && Math.random() > 0.58) spawnHazard();
    }
    if (spawnHazardTimer > Math.max(0.7, 1.35 - sector * 0.07)) {
      spawnHazardTimer = 0;
      const burstCount = Math.min(2 + sector, 5);
      for (let i = 0; i < burstCount; i++) spawnHazard();
    }

    collectibles.forEach((star, i) => {
      star.position.z += speed * 3.4;
      star.rotation.z += delta * 1.2;
      star.rotation.y += delta * 0.8;
      const dx = star.position.x - ship.position.x;
      const dy = star.position.y - ship.position.y;
      const dz = star.position.z - ship.position.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 1.35) {
        scene.remove(star);
        collectibles.splice(i, 1);
        lives--;
        playTone(90, 0.25);
        updateHud();
        ship.scale.setScalar(0.75);
        setTimeout(() => ship.scale.setScalar(1.35), 180);
        if (lives <= 0) endGame();
      } else if (star.position.z > 16) {
        scene.remove(star);
        collectibles.splice(i, 1);
      }
    });

    hazards.forEach((hazard, i) => {
      hazard.position.z += speed * 3.1;
      hazard.rotation.x += hazard.userData.spin.x * delta;
      hazard.rotation.y += hazard.userData.spin.y * delta;
      const dx = hazard.position.x - ship.position.x;
      const dy = hazard.position.y - ship.position.y;
      const dz = hazard.position.z - ship.position.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 1.55) {
        scene.remove(hazard);
        hazards.splice(i, 1);
        lives--;
        updateHud();
        playTone(90, 0.25);
        ship.scale.setScalar(0.75);
        setTimeout(() => ship.scale.setScalar(1.35), 160);
        if (lives <= 0) endGame();
      } else if (hazard.position.z > 16) {
        scene.remove(hazard);
        hazards.splice(i, 1);
      }
    });

    pulses.forEach((pulse, i) => {
      pulse.life -= delta * 1.2;
      pulse.mesh.scale.setScalar(1 + (1 - pulse.life) * 8);
      pulse.mesh.material.opacity = pulse.life * 0.9;
      if (pulse.life <= 0) {
        scene.remove(pulse.mesh);
        pulses.splice(i, 1);
      }
    });
  }

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, ship.position.x * 0.12, 0.025);
  camera.lookAt(ship.position.x * 0.08, -1, -12);
  renderer.render(scene, camera);
}

updateHud();
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
});
