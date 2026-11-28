import * as THREE from "three";

// Load an image on a dark background, crush contrast like a raw 90s VHS/CCTV capture,
// and key out dark background/tape-edge pixels into smooth transparency
function loadAlphaKeyedTexture(url, thresholdLow = 26, thresholdHigh = 72) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const tex = new THREE.CanvasTexture(c);

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    // Downsample slightly then draw back for authentic gritty CCTV texture (removes smooth AI gloss)
    c.width = 320;
    c.height = 480;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    const w = c.width;
    const h = c.height;

    for (let y = 0; y < h; y++) {
      const ny = Math.abs((y / h) * 2 - 1);
      const edgeY = ny > 0.82 ? Math.max(0, 1 - (ny - 0.82) / 0.18) : 1;
      for (let x = 0; x < w; x++) {
        const nx = Math.abs((x / w) * 2 - 1);
        const edgeX = nx > 0.72 ? Math.max(0, 1 - (nx - 0.72) / 0.28) : 1;

        const idx = (y * w + x) * 4;
        const rawLum = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
        // High-contrast monochrome analog grain
        const grain = (Math.random() - 0.5) * 18;
        const cLum = Math.max(0, Math.min(255, (rawLum - 110) * 1.45 + 110 + grain));

        d[idx] = cLum * 0.94;
        d[idx + 1] = cLum * 0.96;
        d[idx + 2] = cLum * 0.92;

        let alpha = 1;
        if (rawLum < thresholdLow) {
          alpha = 0;
        } else if (rawLum < thresholdHigh) {
          alpha = (rawLum - thresholdLow) / (thresholdHigh - thresholdLow);
        }
        d[idx + 3] = Math.round(alpha * edgeX * edgeY * 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

export class HorrorEntities {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.bodyTex = loadAlphaKeyedTexture("./assets/ghost_body.jpg", 26, 72);

    this.ghost = this._createPhotorealisticEntity(false);
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.ghostTimer = 0;

    this.chaser = this._createPhotorealisticEntity(true);
    this.chaser.visible = false;
    this.scene.add(this.chaser);
    this.chaseActive = false;
    this.chaseSpeed = 3.2;

    this.handsGroup = this._createPaleHands();
    this.handsGroup.visible = false;
    this.camera.add(this.handsGroup);
    this.handsAnim = 0;
    this.handsActive = false;
  }

  _createPhotorealisticEntity(isChaser) {
    const g = new THREE.Group();

    // Tall photorealistic horror figure plane (transparent keyed black background)
    const mat = new THREE.MeshStandardMaterial({
      map: this.bodyTex,
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
      roughness: 0.85,
      emissiveMap: this.bodyTex,
      emissive: new THREE.Color(isChaser ? 0xffe0e2 : 0xd8e2f0),
      emissiveIntensity: isChaser ? 0.52 : 0.35
    });

    const figurePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.22), mat);
    figurePlane.position.y = 1.12;
    g.add(figurePlane);

    // Subtle second cross-shadow depth layer behind for volume in dim light
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 2.24),
      new THREE.MeshBasicMaterial({
        map: this.bodyTex,
        color: 0x060408,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      })
    );
    shadowPlane.position.set(0, 1.12, -0.06);
    g.add(shadowPlane);

    // Cold eerie rim/underlight so the terrifying face stands out in flickering darkness
    const aura = new THREE.PointLight(
      isChaser ? 0xd91828 : 0x8da0b8,
      isChaser ? 1.9 : 0.7,
      isChaser ? 5.2 : 2.8
    );
    aura.position.set(0, 1.85, 0.72);
    g.add(aura);

    g.userData.figurePlane = figurePlane;
    return g;
  }

  _createPaleHands() {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb5b3a8, roughness: 0.78 });
    const nailMat = new THREE.MeshStandardMaterial({ color: 0x1a0e10, roughness: 0.35 });

    const makeHand = (side) => {
      const h = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.032), skinMat);
      h.add(palm);
      for (let i = 0; i < 5; i++) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.24, 6), skinMat);
        finger.position.set(-0.056 + i * 0.028, 0.18, 0);
        finger.rotation.z = (i - 2) * 0.095;
        h.add(finger);

        const nail = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.05, 5), nailMat);
        nail.position.set(-0.056 + i * 0.028 + (i - 2) * -0.012, 0.31, 0.006);
        h.add(nail);
      }
      h.position.set(side * 0.48, -0.18, -0.36);
      h.rotation.z = -side * 0.38;
      return h;
    };

    this.leftHand = makeHand(-1);
    this.rightHand = makeHand(1);
    group.add(this.leftHand, this.rightHand);
    return group;
  }

  spawnGhostSighting(pos, lookAtPos, duration = 2.2) {
    this.ghost.position.copy(pos);
    this.ghost.lookAt(lookAtPos.x, pos.y, lookAtPos.z);
    this.ghost.visible = true;
    this.ghostTimer = duration;
  }

  hideGhost() {
    this.ghost.visible = false;
    this.ghostTimer = 0;
  }

  startChase(spawnPos, speed) {
    this.chaser.position.copy(spawnPos);
    this.chaser.visible = true;
    this.chaseActive = true;
    this.chaseSpeed = speed;
  }

  stopChase() {
    this.chaseActive = false;
    this.chaser.visible = false;
  }

  startHandsAttack() {
    this.handsActive = true;
    this.handsAnim = 0;
    this.handsGroup.visible = true;
  }

  resetHands() {
    this.handsActive = false;
    this.handsAnim = 0;
    this.handsGroup.visible = false;
  }

  update(dt, playerPos, onCaught) {
    const now = performance.now();

    if (this.ghost.visible) {
      this.ghostTimer -= dt;
      this.ghost.lookAt(playerPos.x, this.ghost.position.y, playerPos.z);
      const fp = this.ghost.userData.figurePlane;
      if (fp) {
        fp.rotation.z = (Math.random() - 0.5) * 0.14;
      }
      if (this.ghostTimer <= 0) {
        this.ghost.visible = false;
      }
    }

    if (this.chaseActive && this.chaser.visible) {
      const dx = playerPos.x - this.chaser.position.x;
      const dz = playerPos.z - this.chaser.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.01) {
        const step = this.chaseSpeed * dt;
        this.chaser.position.x += (dx / dist) * step;
        this.chaser.position.z += (dz / dist) * step;
        this.chaser.lookAt(playerPos.x, this.chaser.position.y, playerPos.z);

        // Uncanny lurching & rapid horror twitching while sprinting toward player
        const t = now * 0.026;
        this.chaser.position.y = Math.abs(Math.sin(t)) * 0.16;
        const fp = this.chaser.userData.figurePlane;
        if (fp) {
          fp.rotation.z = Math.sin(t * 0.8) * 0.09 + (Math.random() - 0.5) * 0.14;
        }
      }

      if (dist < 0.95) {
        this.chaseActive = false;
        if (onCaught) onCaught();
      }
    }

    if (this.handsActive) {
      this.handsAnim = Math.min(1, this.handsAnim + dt * 0.68);
      const ease = this.handsAnim * this.handsAnim;
      const jitter = this.handsAnim > 0.6 ? (Math.random() - 0.5) * 0.022 : 0;
      this.leftHand.position.set(-0.48 + ease * 0.39 + jitter, -0.18 + ease * 0.16, -0.36 + ease * 0.21);
      this.rightHand.position.set(0.48 - ease * 0.39 - jitter, -0.18 + ease * 0.16, -0.36 + ease * 0.21);
      this.leftHand.rotation.z = 0.38 - ease * 0.25;
      this.rightHand.rotation.z = -0.38 + ease * 0.25;
    }
  }
}

// Preload photorealistic jumpscare image
const jumpscareImg = new Image();
jumpscareImg.src = "./assets/jumpscare_face.jpg";

export function drawJumpscareFace(canvas) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const jx = (Math.random() - 0.5) * 34;
  const jy = (Math.random() - 0.5) * 28;
  const scale = 1.06 + Math.random() * 0.18;

  const invertFlash = Math.random() < 0.16;
  ctx.fillStyle = invertFlash ? "#2b0004" : "#000000";
  ctx.fillRect(0, 0, w, h);

  if (jumpscareImg.complete && jumpscareImg.naturalWidth > 0) {
    ctx.save();
    ctx.translate(w / 2 + jx, h / 2 + jy);
    ctx.scale(scale, scale);
    ctx.rotate((Math.random() - 0.5) * 0.1);
    if (invertFlash) {
      ctx.filter = "grayscale(1) invert(1) contrast(2.2)";
    } else {
      ctx.filter = "grayscale(0.85) contrast(1.65) brightness(0.95)";
    }
    ctx.drawImage(jumpscareImg, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Harsh crimson & white found-footage glitch tears
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(220, 0, 20, 0.4)" : "rgba(255, 255, 255, 0.2)";
    ctx.fillRect(0, Math.random() * h, w, 1.5 + Math.random() * 7);
  }
}
