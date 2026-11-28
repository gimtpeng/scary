import * as THREE from "three";

// Load ghost image on pure black background, preserving original white/blood-red colors
// while keying out black background pixels into smooth transparency
function loadAlphaKeyedTexture(url, thresholdLow = 10, thresholdHigh = 32) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const tex = new THREE.CanvasTexture(c);

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    const w = c.width;
    const h = c.height;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = d[idx];
        const g = d[idx + 1];
        const b = d[idx + 2];
        const maxCh = Math.max(r, g, b);

        // Keep dark eyes/hair inside the face area opaque, only key out pure black outer background
        const nx = (x / w) * 2 - 1;
        const ny = (y / h) * 2 - 1;
        const inFaceCore = nx * nx * 1.9 + (ny + 0.08) * (ny + 0.08) * 1.5 < 0.42;

        let alpha = 1;
        if (!inFaceCore) {
          if (maxCh < thresholdLow) {
            alpha = 0;
          } else if (maxCh < thresholdHigh) {
            alpha = (maxCh - thresholdLow) / (thresholdHigh - thresholdLow);
          }
        }
        d[idx + 3] = Math.round(alpha * 255);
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

    this.bodyTex = loadAlphaKeyedTexture("./assets/ghost_body.jpg", 10, 32);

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

    // Dark shadowy shroud body beneath the floating cursed face
    const shroudMat = new THREE.MeshStandardMaterial({ color: 0x050406, roughness: 0.96 });
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 1.55, 10), shroudMat);
    shroud.position.y = 0.78;
    g.add(shroud);

    // Vivid cursed face plane floating at eye level
    const figurePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), mat);
    figurePlane.position.set(0, 1.78, 0.12);
    g.add(figurePlane);

    // Cold eerie rim/underlight so the terrifying face stands out in flickering darkness
    const aura = new THREE.PointLight(
      isChaser ? 0xd91828 : 0xb8c4d4,
      isChaser ? 1.9 : 0.75,
      isChaser ? 5.2 : 3.0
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
      ctx.filter = "invert(1) contrast(1.8)";
    } else {
      ctx.filter = "contrast(1.22) saturate(1.2)";
    }
    // Preserve aspect ratio centered on pitch black so the face isn't stretched
    const aspect = jumpscareImg.naturalWidth / jumpscareImg.naturalHeight;
    const drawH = h * 1.04;
    const drawW = drawH * aspect;
    ctx.drawImage(jumpscareImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Harsh crimson & white found-footage glitch tears
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(220, 0, 20, 0.4)" : "rgba(255, 255, 255, 0.2)";
    ctx.fillRect(0, Math.random() * h, w, 1.5 + Math.random() * 7);
  }
}
