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

// Procedural adorable kawaii ghost for Baby Mode!
export function drawCuteGhostOnCtx(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft white wavy ghost sheet body
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, -30, 88, Math.PI, 0, false);
  ctx.lineTo(88, 72);
  ctx.quadraticCurveTo(66, 98, 44, 72);
  ctx.quadraticCurveTo(22, 98, 0, 72);
  ctx.quadraticCurveTo(-22, 98, -44, 72);
  ctx.quadraticCurveTo(-66, 98, -88, 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffd1e6";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Cute stubby little arms
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-92, 6, 22, 14, -0.35, 0, Math.PI * 2);
  ctx.ellipse(92, 6, 22, 14, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Big sparkly anime eyes
  for (const ex of [-32, 32]) {
    ctx.fillStyle = "#2b2233";
    ctx.beginPath();
    ctx.ellipse(ex, -28, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - 5, -34, 5.5, 0, Math.PI * 2);
    ctx.arc(ex + 4, -22, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rosy pink blush cheeks
  ctx.fillStyle = "rgba(255, 130, 175, 0.65)";
  ctx.beginPath();
  ctx.ellipse(-56, -4, 16, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(56, -4, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny happy ":3" smile
  ctx.strokeStyle = "#2b2233";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-8, -4, 8, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, -4, 8, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Cute pink ribbon on top
  ctx.fillStyle = "#ff85b3";
  ctx.beginPath();
  ctx.ellipse(-18, -112, 16, 10, -0.3, 0, Math.PI * 2);
  ctx.ellipse(18, -112, 16, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff5c99";
  ctx.beginPath();
  ctx.arc(0, -110, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function createCuteGhostTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  drawCuteGhostOnCtx(ctx, 256, 276, 1.55);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSculptedHorrorFaceTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Pale corpse skin with gaunt shadowed contours
  const grad = ctx.createRadialGradient(256, 225, 28, 256, 256, 275);
  grad.addColorStop(0, "#d8d3c6");
  grad.addColorStop(0.45, "#9a9488");
  grad.addColorStop(0.78, "#47423e");
  grad.addColorStop(1, "#121010");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Grime, bruises, and fine skin texture
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 5 === 0 ? "rgba(65, 12, 16, 0.22)" : "rgba(0, 0, 0, 0.14)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 6, 1 + Math.random() * 5);
  }

  // Dark veins around eyes and temples
  ctx.strokeStyle = "rgba(42, 10, 16, 0.45)";
  for (let v = 0; v < 24; v++) {
    ctx.lineWidth = 1 + Math.random() * 1.4;
    ctx.beginPath();
    let vx = 70 + Math.random() * 372;
    let vy = 70 + Math.random() * 300;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 4; s++) {
      vx += (Math.random() - 0.5) * 36;
      vy += (Math.random() - 0.5) * 36;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Hollow sunken cheekbones
  for (const cx of [130, 382]) {
    const ch = ctx.createRadialGradient(cx, 295, 10, cx, 295, 80);
    ch.addColorStop(0, "rgba(8, 4, 6, 0.82)");
    ch.addColorStop(1, "rgba(8, 4, 6, 0)");
    ctx.fillStyle = ch;
    ctx.fillRect(cx - 85, 210, 170, 170);
  }

  // Deep bruised hollow eye sockets & bloodshot staring eyes
  for (const [ex, ey, tilt] of [[176, 202, -0.1], [336, 198, 0.09]]) {
    const orb = ctx.createRadialGradient(ex, ey, 16, ex, ey, 68);
    orb.addColorStop(0, "#050102");
    orb.addColorStop(0.6, "rgba(24, 8, 12, 0.94)");
    orb.addColorStop(1, "rgba(24, 8, 12, 0)");
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 66, 56, tilt, 0, Math.PI * 2);
    ctx.fill();

    // Wide bloodshot sclera
    ctx.fillStyle = "#e3d9c8";
    ctx.beginPath();
    ctx.ellipse(ex, ey, 30, 21, tilt, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(165, 12, 20, 0.8)";
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 28, ey + Math.sin(a) * 19);
      ctx.lineTo(ex + Math.cos(a) * 12, ey + Math.sin(a) * 9);
      ctx.stroke();
    }

    // Tiny staring pupil
    ctx.fillStyle = "#180d0b";
    ctx.beginPath();
    ctx.arc(ex, ey, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ex - 2.5, ey - 2.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Dark tear streaks
    ctx.fillStyle = "rgba(10, 2, 4, 0.78)";
    ctx.fillRect(ex - 6, ey + 20, 7, 88);
    ctx.fillRect(ex + 5, ey + 22, 4, 52);
  }

  // Skeletal nose shadow
  ctx.fillStyle = "#1a1113";
  ctx.beginPath();
  ctx.moveTo(256, 228);
  ctx.lineTo(240, 276);
  ctx.lineTo(256, 270);
  ctx.lineTo(272, 276);
  ctx.closePath();
  ctx.fill();

  // Wide unhinged screaming mouth with torn bloodied corners
  ctx.fillStyle = "#070102";
  ctx.beginPath();
  ctx.ellipse(256, 366, 94, 98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#610810";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Torn slit scars extending from mouth corners
  ctx.strokeStyle = "rgba(95, 6, 14, 0.8)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(162, 354);
  ctx.lineTo(116, 336);
  ctx.moveTo(350, 354);
  ctx.lineTo(396, 334);
  ctx.stroke();

  // Overlapping stained teeth
  for (let i = -5; i <= 5; i++) {
    const tx = 256 + i * 15;
    const hTop = 26 + ((Math.abs(i) * 5) % 3) * 5;
    const hBot = 24 + ((Math.abs(i) * 3) % 3) * 4;
    ctx.fillStyle = i % 2 === 0 ? "#ccc2aa" : "#a89c84";
    ctx.strokeStyle = "#2b1612";
    ctx.lineWidth = 1.5;
    ctx.fillRect(tx - 6, 276, 12, hTop);
    ctx.strokeRect(tx - 6, 276, 12, hTop);
    ctx.fillRect(tx - 6, 456 - hBot, 12, hBot);
    ctx.strokeRect(tx - 6, 456 - hBot, 12, hBot);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export class HorrorEntities {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.babyMode = false;

    this.bodyTex = loadAlphaKeyedTexture("./assets/ghost_body.jpg", 10, 32);
    this.cuteTex = createCuteGhostTexture();
    this.sculptedFaceTex = createSculptedHorrorFaceTexture();

    this.ghost = this._createPhotorealisticEntity(false);
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.ghostTimer = 0;

    // Articulated 3D Human Chaser (swaps to cute ghost in Baby Mode)
    this.chaser = this._create3DHumanChaser();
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

  setBabyMode(enabled) {
    this.babyMode = enabled;
    // Update bedroom ghost sighting
    const fp = this.ghost.userData.figurePlane;
    const shroud = this.ghost.userData.shroud;
    const aura = this.ghost.userData.aura;
    if (fp) {
      fp.material.map = enabled ? this.cuteTex : this.bodyTex;
      fp.material.emissiveMap = enabled ? this.cuteTex : this.bodyTex;
      fp.material.emissive.setHex(enabled ? 0xffeef6 : 0xd8e2f0);
      fp.material.emissiveIntensity = enabled ? 0.75 : 0.45;
      fp.material.needsUpdate = true;
      fp.scale.set(enabled ? 1.25 : 1, enabled ? 1.25 : 1, 1);
    }
    if (shroud) shroud.visible = !enabled;
    if (aura) aura.color.setHex(enabled ? 0xffb8d9 : 0xb8c4d4);

    // Toggle 3D human body vs cute ghost sprite on the chaser
    if (this.chaser.userData.humanRig) {
      this.chaser.userData.humanRig.visible = !enabled;
    }
    if (this.chaser.userData.cutePlane) {
      this.chaser.userData.cutePlane.visible = enabled;
    }
    if (this.chaser.userData.aura) {
      this.chaser.userData.aura.color.setHex(enabled ? 0xffb8d9 : 0xd91828);
    }
  }

  _create3DHumanChaser() {
    const root = new THREE.Group();
    const humanRig = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xbcb6a8, roughness: 0.78 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.94 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.95 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.98 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: this.sculptedFaceTex,
      roughness: 0.68,
      emissive: new THREE.Color(0x280a0c),
      emissiveIntensity: 0.55
    });

    // --- LEGS (Articulated for running stride) ---
    const makeLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, 0.96, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.48, 10), pantsMat);
      thigh.position.y = -0.24;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.48;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.46, 10), pantsMat);
      shin.position.y = -0.23;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), skinMat);
      foot.position.set(0, -0.46, 0.07);
      knee.add(shin, foot);

      hip.add(knee);
      hip.userData.knee = knee;
      return hip;
    };

    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    humanRig.add(legL, legR);

    // --- TORSO & HUNCHED SHOULDERS ---
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.98, 0);
    torsoGroup.rotation.x = 0.18; // Creepy predatory forward hunch

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.2), pantsMat);
    pelvis.position.y = 0.06;
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.34, 10), clothMat);
    waist.position.y = 0.28;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.22), clothMat);
    chest.position.y = 0.56;
    torsoGroup.add(pelvis, waist, chest);

    // Tattered coat/shirt hem strips
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.02), clothMat);
      rag.position.set(Math.cos(ang) * 0.17, 0.0, Math.sin(ang) * 0.11);
      rag.rotation.y = -ang;
      torsoGroup.add(rag);
    }

    // --- ARTICULATED ARMS + 5-FINGERED HANDS ---
    const makeArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.25, 0.68, 0.02);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.044, 0.38, 8), clothMat);
      upper.position.y = -0.19;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.38;
      elbow.rotation.x = -0.85; // Bent forward reaching for the player

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.36, 8), skinMat);
      forearm.position.y = -0.18;
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.03), skinMat);
      palm.position.y = -0.39;
      elbow.add(forearm, palm);

      for (let f = -2; f <= 2; f++) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.11, 5), skinMat);
        finger.position.set(f * 0.015, -0.48, 0.015);
        finger.rotation.x = 0.25;
        elbow.add(finger);
      }

      shoulder.add(elbow);
      shoulder.userData.elbow = elbow;
      return shoulder;
    };

    const armL = makeArm(-1);
    const armR = makeArm(1);
    torsoGroup.add(armL, armR);

    // --- NECK & SCULPTED 3D HORROR HEAD ---
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.16, 8), skinMat);
    neck.position.set(0, 0.79, 0.04);
    neck.rotation.x = 0.2;
    torsoGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.96, 0.08);
    headGroup.rotation.z = 0.3; // Unnaturally snapped head tilt

    // 3D Cranium + elongated jaw contour
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 20), skinMat);
    cranium.scale.set(0.88, 1.18, 0.96);
    headGroup.add(cranium);

    // Curved 3D face mask with our custom-painted horror texture
    const faceMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.158, 22, 22, -Math.PI * 0.44, Math.PI * 0.88, 0.18, Math.PI * 0.76),
      faceMat
    );
    faceMesh.rotation.y = -Math.PI / 2;
    faceMesh.scale.set(0.96, 1.18, 0.88);
    faceMesh.position.z = 0.012;
    headGroup.add(faceMesh);

    // 3D Tangled Black Hair Cap & Hanging Strands
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.164, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(0.9, 1.15, 0.98);
    hairCap.position.set(0, 0.02, -0.02);
    headGroup.add(hairCap);

    for (let i = 0; i < 16; i++) {
      const a = -1.7 + (i / 15) * 3.4;
      const strand = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.34 + (i % 3) * 0.09, 0.016), hairMat);
      strand.position.set(Math.sin(a) * 0.145, -0.02, Math.cos(a) * 0.1 - 0.04);
      strand.rotation.z = -Math.sin(a) * 0.15;
      headGroup.add(strand);
    }

    torsoGroup.add(headGroup);
    humanRig.add(torsoGroup);
    root.add(humanRig);

    // Cute ghost plane (only shown in Baby Mode)
    const cuteMat = new THREE.MeshStandardMaterial({
      map: this.cuteTex,
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
      emissiveMap: this.cuteTex,
      emissive: new THREE.Color(0xffeef6),
      emissiveIntensity: 0.75
    });
    const cutePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), cuteMat);
    cutePlane.position.set(0, 1.45, 0);
    cutePlane.visible = false;
    root.add(cutePlane);

    // Dramatic red/cold face illumination during chase
    const aura = new THREE.PointLight(0xd91828, 1.9, 5.2);
    aura.position.set(0, 1.85, 0.72);
    root.add(aura);

    root.userData.humanRig = humanRig;
    root.userData.cutePlane = cutePlane;
    root.userData.legL = legL;
    root.userData.legR = legR;
    root.userData.armL = armL;
    root.userData.armR = armR;
    root.userData.headGroup = headGroup;
    root.userData.aura = aura;
    return root;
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
    g.userData.shroud = shroud;
    g.userData.aura = aura;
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

        // Articulated 3D human sprinting animation + uncanny head-twitching!
        const t = now * 0.018;
        this.chaser.position.y = Math.abs(Math.sin(t)) * 0.11;

        if (!this.babyMode && this.chaser.userData.legL) {
          const legSwing = Math.sin(t) * 0.85;
          this.chaser.userData.legL.rotation.x = legSwing;
          this.chaser.userData.legR.rotation.x = -legSwing;
          this.chaser.userData.legL.userData.knee.rotation.x = Math.max(0, -legSwing * 0.9);
          this.chaser.userData.legR.userData.knee.rotation.x = Math.max(0, legSwing * 0.9);

          // Arms reaching & pumping frantically forward
          this.chaser.userData.armL.rotation.x = -0.75 - Math.sin(t) * 0.55;
          this.chaser.userData.armR.rotation.x = -0.75 + Math.sin(t) * 0.55;

          // Terrifying erratic head twitching
          const hg = this.chaser.userData.headGroup;
          if (hg) {
            hg.rotation.z = 0.3 + (Math.random() - 0.5) * 0.48;
            hg.rotation.y = (Math.random() - 0.5) * 0.25;
            hg.rotation.x = (Math.random() - 0.5) * 0.2;
          }
        } else if (this.chaser.userData.cutePlane) {
          this.chaser.userData.cutePlane.rotation.z = Math.sin(t * 0.6) * 0.12;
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

export function drawJumpscareFace(canvas, babyMode = false) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  if (babyMode) {
    // Super cute pastel "BOO! ♡" card instead of scary jumpscare!
    const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
    grad.addColorStop(0, "#fff5fa");
    grad.addColorStop(1, "#ffd4e8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const bounce = Math.sin(performance.now() * 0.018) * 14;
    drawCuteGhostOnCtx(ctx, w / 2, h / 2 + 12 + bounce, 1.35);

    ctx.fillStyle = "#ff5c99";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BOO! ♡", w / 2, 64);
    return;
  }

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
