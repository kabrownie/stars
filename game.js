import * as THREE from "three";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d12);
scene.fog = new THREE.Fog(0x080d12, 45, 175);

const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 260);
camera.position.set(0, 2.5, 23);
camera.lookAt(0, -14, -22);

scene.add(new THREE.HemisphereLight(0xb5c9db, 0x10151c, 1.35));
const moonLight = new THREE.DirectionalLight(0xc8e1ff, 1.6);
moonLight.position.set(-7, 12, 8);
scene.add(moonLight);

const roadY = -7.7;
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 210),
  new THREE.MeshStandardMaterial({ color: 0x20262d, roughness: 0.92, metalness: 0.05 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, roadY, -72);
scene.add(road);

const shoulderMaterial = new THREE.MeshStandardMaterial({ color: 0x32383c, roughness: 1 });
for (const x of [-10.5, 10.5]) {
  const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(3, 210), shoulderMaterial);
  shoulder.rotation.x = -Math.PI / 2;
  shoulder.position.set(x, roadY + 0.015, -72);
  scene.add(shoulder);
}

const laneDashes = [];
const dashMaterial = new THREE.MeshBasicMaterial({ color: 0xe7e6d9 });
for (const x of [-2.7, 2.7]) {
  for (let i = 0; i < 16; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 4), dashMaterial);
    dash.position.set(x, roadY + 0.035, -155 + i * 12);
    scene.add(dash);
    laneDashes.push(dash);
  }
}

const edgeLines = [];
const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0xf2cc6d });
for (const x of [-8.35, 8.35]) {
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 210), edgeMaterial);
  line.position.set(x, roadY + 0.04, -72);
  scene.add(line);
  edgeLines.push(line);
}

const roadsideLights = [];
const postMaterial = new THREE.MeshStandardMaterial({ color: 0x66737b, metalness: 0.65, roughness: 0.36 });
const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xffdca0 });
for (let i = 0; i < 14; i++) {
  for (const side of [-1, 1]) {
    const post = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 5.2, 8), postMaterial);
    pole.position.y = 2.6;
    post.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), postMaterial);
    arm.position.set(-side * 0.55, 5.1, 0);
    post.add(arm);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), lampMaterial);
    lamp.position.set(-side * 1.05, 5.03, 0);
    post.add(lamp);
    post.position.set(side * 9.5, roadY, -145 + i * 15);
    scene.add(post);
    roadsideLights.push(post);
  }
}

function makeCar(color, isPlayer = false) {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.48,
    roughness: 0.3
  });
  const trim = new THREE.MeshStandardMaterial({
    color: isPlayer ? 0x8be4dc : 0x303a42,
    metalness: 0.62,
    roughness: 0.28
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x172b37,
    metalness: 0.55,
    roughness: 0.16
  });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101316, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.66, 3.75), paint);
  body.position.y = 0.28;
  car.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.2, 1.1), paint);
  hood.position.set(0, 0.68, -1.05);
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.83, 1.82), trim);
  cabin.position.set(0, 0.92, 0.22);
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.58, 0.08), glass);
  windshield.position.set(0, 1.02, -0.55);
  windshield.rotation.x = -0.22;
  car.add(windshield);

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.52, 0.08), glass);
  rearWindow.position.set(0, 1.02, 1.02);
  rearWindow.rotation.x = 0.22;
  car.add(rearWindow);

  for (const x of [-1.0, 1.0]) {
    for (const z of [-1.15, 1.15]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 16), rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, -0.05, z);
      car.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 12), trim);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(x, -0.05, z);
      car.add(hub);
    }
  }

  for (const x of [-0.66, 0.66]) {
    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.17, 0.06),
      new THREE.MeshBasicMaterial({ color: isPlayer ? 0xcafff4 : 0xfff0cf })
    );
    headlight.position.set(x, 0.39, -1.91);
    car.add(headlight);

    const taillight = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.17, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xff453d })
    );
    taillight.position.set(x, 0.4, 1.91);
    car.add(taillight);
  }

  if (isPlayer) {
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.25), trim);
    spoiler.position.set(0, 0.78, 1.66);
    car.add(spoiler);
  }

  return car;
}

const player = makeCar(0x167f83, true);
player.position.set(0, roadY + 0.48, 10);
player.scale.setScalar(1.15);
scene.add(player);

const traffic = [];
const trafficColors = [0xc74336, 0x3e668d, 0xd5a343, 0x606f70, 0x7d638b, 0xe5e4d7];
const lanePositions = [-5.4, 0, 5.4];
let lives = 2;
let sector = 1;
let playing = false;
let speedKmh = 90;
let targetX = 0;
let distance = 0;
let velocityX = 0;
let invulnerability = 0;
let spawnTimer = 0;
let muted = false;

const scoreEl = document.getElementById("score");
const speedEl = document.getElementById("level");
const livesEls = [...document.querySelectorAll("#lives span")];
const objectiveText = document.getElementById("objectiveText");

function playTone(freq, duration = 0.1) {
  if (muted) return;
  try {
    const context = playTone.context || (playTone.context = new AudioContext());
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = freq;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.06, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch (_) {}
}

function updateHud() {
  scoreEl.textContent = String(Math.floor(distance)).padStart(6, "0");
  speedEl.textContent = String(Math.round(speedKmh)).padStart(3, "0");
  objectiveText.textContent = "Avoid traffic";
  livesEls.forEach((el, i) => el.classList.toggle("empty", i >= lives));
}

function resetGame() {
  distance = 0;
  lives = 2;
  sector = 1;
  speedKmh = 90;
  targetX = 0;
  velocityX = 0;
  invulnerability = 0;
  spawnTimer = 0;
  player.visible = true;
  player.position.set(0, roadY + 0.48, 10);
  player.rotation.set(0, 0, 0);
  traffic.forEach(({ car }) => scene.remove(car));
  traffic.length = 0;
  spawnTraffic();
  spawnTimer = 0.45;
  updateHud();
}

function startGame() {
  resetGame();
  playing = true;
  document.getElementById("startScreen").classList.remove("visible");
  document.getElementById("gameOver").classList.remove("visible");
  playTone(220, 0.16);
}

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", startGame);
document.getElementById("soundButton").addEventListener("click", event => {
  muted = !muted;
  event.currentTarget.classList.toggle("muted", muted);
});

const keys = {};
addEventListener("keydown", event => {
  keys[event.code] = true;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
    event.preventDefault();
  }
});
addEventListener("keyup", event => {
  keys[event.code] = false;
});

canvas.addEventListener("pointermove", event => {
  if (playing) targetX = ((event.clientX / innerWidth) * 2 - 1) * 6.5;
});

function endGame() {
  playing = false;
  document.getElementById("finalScore").textContent = String(Math.floor(distance)).padStart(6, "0");
  document.getElementById("gameOver").classList.add("visible");
}

function spawnTraffic() {
  const lane = Math.floor(Math.random() * lanePositions.length);
  const car = makeCar(trafficColors[Math.floor(Math.random() * trafficColors.length)]);
  car.position.set(lanePositions[lane], roadY + 0.48, -44);
  car.scale.setScalar(0.96 + Math.random() * 0.12);
  scene.add(car);
  traffic.push({
    car,
    relativeSpeed: 0.45 + Math.random() * 0.12 + Math.min(sector * 0.015, 0.22)
  });
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const time = clock.elapsedTime;

  if (playing) {
    const accelerating = keys.KeyW || keys.ArrowUp;
    const braking = keys.KeyS || keys.ArrowDown;
    if (accelerating) speedKmh = Math.min(180, speedKmh + 42 * delta);
    else if (braking) speedKmh = Math.max(55, speedKmh - 68 * delta);
    else speedKmh = THREE.MathUtils.damp(speedKmh, 90 + (sector - 1) * 5, 0.12, delta);

    const roadSpeed = speedKmh / 3.6;
    distance += roadSpeed * delta;
    const nextSector = Math.floor(distance / 350) + 1;
    if (nextSector > sector) {
      sector = nextSector;
      const flash = document.getElementById("sectorFlash");
      flash.textContent = `TRAFFIC ${String(sector).padStart(2, "0")}`;
      flash.classList.remove("animate");
      void flash.offsetWidth;
      flash.classList.add("animate");
      playTone(540, 0.24);
    }

    const left = keys.KeyA || keys.ArrowLeft;
    const right = keys.KeyD || keys.ArrowRight;
    const steering = Number(right) - Number(left);
    const pointerSteering = THREE.MathUtils.clamp((targetX - player.position.x) * 0.75, -1, 1);
    const input = steering || pointerSteering;
    velocityX = (velocityX + input * 20 * delta) * Math.exp(-3.1 * delta);
    velocityX = THREE.MathUtils.clamp(velocityX, -8, 8);
    player.position.x += velocityX * delta;

    const roadEdge = 7.15;
    if (player.position.x < -roadEdge || player.position.x > roadEdge) {
      player.position.x = THREE.MathUtils.clamp(player.position.x, -roadEdge, roadEdge);
      velocityX *= -0.45;
    }
    player.rotation.z = THREE.MathUtils.damp(player.rotation.z, -velocityX * 0.055, 5, delta);
    player.rotation.y = THREE.MathUtils.damp(player.rotation.y, -velocityX * 0.025, 5, delta);

    for (const dash of laneDashes) {
      dash.position.z += roadSpeed * delta;
      if (dash.position.z > 18) dash.position.z -= 192;
    }
    for (const light of roadsideLights) {
      light.position.z += roadSpeed * delta;
      if (light.position.z > 24) light.position.z -= 210;
    }

    spawnTimer += delta;
    const spawnInterval = Math.max(0.55, 1.3 - (sector - 1) * 0.07);
    if (spawnTimer >= spawnInterval) {
      spawnTimer = 0;
      spawnTraffic();
    }

    for (let i = traffic.length - 1; i >= 0; i--) {
      const item = traffic[i];
      const otherCar = item.car;
      otherCar.position.z += roadSpeed * item.relativeSpeed * delta;
      otherCar.rotation.y = Math.sin(time + i) * 0.015;
      const dx = otherCar.position.x - player.position.x;
      const dz = otherCar.position.z - player.position.z;

      if (invulnerability <= 0 && Math.abs(dx) < 1.8 && Math.abs(dz) < 3.5) {
        scene.remove(otherCar);
        traffic.splice(i, 1);
        lives--;
        invulnerability = 1.2;
        velocityX += (dx === 0 ? (Math.random() < 0.5 ? -1 : 1) : -Math.sign(dx)) * 6;
        velocityX = THREE.MathUtils.clamp(velocityX, -8, 8);
        player.visible = false;
        updateHud();
        playTone(75, 0.3);
        if (lives <= 0) endGame();
        continue;
      }

      if (otherCar.position.z > 20) {
        scene.remove(otherCar);
        traffic.splice(i, 1);
      }
    }

    if (invulnerability > 0) {
      invulnerability = Math.max(0, invulnerability - delta);
      player.visible = invulnerability === 0 || Math.floor(time * 14) % 2 === 0;
    }
    updateHud();
  }

  camera.position.x = THREE.MathUtils.damp(camera.position.x, player.position.x * 0.15, 1.8, delta);
  camera.lookAt(player.position.x * 0.08, -14, -22);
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
