import * as THREE from "three";
import { drawCuteGhostOnCtx } from "./entities.js";

export class ApartmentWorld {
  constructor(scene, monitorCanvas) {
    this.scene = scene;
    this.monitorCanvas = monitorCanvas;
    this.interactables = [];
    this.colliders = [];

    this.doorOpen = false;
    this.doorLocked = false;
    this.doorAngle = 0;
    this.doorTargetAngle = 0;

    this.anomalies = {
      clock: "normal", // 'normal' | 'backwards' | 'frozen'
      window: "normal", // 'normal' | 'red_moon' | 'void' | 'figure'
      mirror: "normal", // 'normal' | 'ghost'
      shelf: "normal", // 'normal' | 'upside_down'
      painting: "normal", // 'normal' | 'eyes'
      pc: "normal",
      wardrobe: "normal", // 'normal' | 'entity'
      tv: "normal", // 'normal' | 'static_face'
      doll: "normal", // 'normal' | 'staring'
      poster: "normal", // 'normal' | 'cursed'
      fan: "normal", // 'normal' | 'frenzy'
      footprints: "normal", // 'normal' | 'blood'
      bath_mirror: "normal", // 'normal' | 'blood_writing'
      storage: "normal", // 'normal' | 'floating_boxes'
      spare_room: "normal", // 'normal' | 'chair_watcher'
      washer: "normal" // 'normal' | 'blood_spin'
    };

    this.wardrobeOpen = false;
    this.wardrobeAngle = 0;
    this.wardrobeTargetAngle = 0;
    this.fanAngle = 0;

    this.clockTimeSec = 2 * 3600 + 14 * 60; // 02:14
    this.morningMode = false;
    this.babyMode = false;
    this.flickerTimer = 0;
    this.booksGroup = null;
    this.revolverGroup = null;
    this.deliveryBag = null;
    this.ramenSteam = null;
    this.stoveGlow = null;

    this._createTextures();
    this._buildLights();
    this._buildArchitecture();
    this._buildBedroomFurniture();
    this._buildHallwayAndKitchen();
  }

  _createTextures() {
    // High-detail Wood Floor texture (512x512 with grain & plank joints)
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const fctx = floorCanvas.getContext("2d");
    fctx.fillStyle = "#2b1f17";
    fctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      const y = i * 64;
      fctx.fillStyle = i % 2 === 0 ? "#30231a" : "#261b14";
      fctx.fillRect(0, y, 512, 62);
      // Wood grain streaks
      for (let g = 0; g < 18; g++) {
        fctx.fillStyle = g % 2 === 0 ? "rgba(0,0,0,0.12)" : "rgba(120,85,55,0.08)";
        fctx.fillRect(0, y + Math.random() * 60, 512, 1 + Math.random() * 2);
      }
      // Vertical staggered plank joint
      const jointX = ((i * 173) % 420) + 40;
      fctx.fillStyle = "#140e0a";
      fctx.fillRect(jointX, y, 2, 62);
      fctx.fillRect(0, y + 62, 512, 2);
    }
    this.floorTex = new THREE.CanvasTexture(floorCanvas);
    this.floorTex.wrapS = THREE.RepeatWrapping;
    this.floorTex.wrapT = THREE.RepeatWrapping;
    this.floorTex.repeat.set(4, 8);

    // Textured Apartment Wallpaper (256x256 with weave & subtle water stain)
    const wallCanvas = document.createElement("canvas");
    wallCanvas.width = 256;
    wallCanvas.height = 256;
    const wctx = wallCanvas.getContext("2d");
    wctx.fillStyle = "#262830";
    wctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      wctx.fillStyle = x % 16 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.1)";
      wctx.fillRect(x, 0, 2, 256);
    }
    for (let n = 0; n < 300; n++) {
      wctx.fillStyle = "rgba(0,0,0,0.08)";
      wctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }
    // Subtle dark moisture shadow at bottom
    const stain = wctx.createLinearGradient(0, 180, 0, 256);
    stain.addColorStop(0, "rgba(0,0,0,0)");
    stain.addColorStop(1, "rgba(0,0,0,0.28)");
    wctx.fillStyle = stain;
    wctx.fillRect(0, 180, 256, 76);
    this.wallTex = new THREE.CanvasTexture(wallCanvas);
    this.wallTex.wrapS = THREE.RepeatWrapping;
    this.wallTex.wrapT = THREE.RepeatWrapping;
    this.wallTex.repeat.set(6, 2);

    // Monitor composite desktop CanvasTexture (always shows Windows desktop in 3D!)
    this.monitorCompositeCanvas = document.createElement("canvas");
    this.monitorCompositeCanvas.width = 640;
    this.monitorCompositeCanvas.height = 440;
    this.monitorTex = new THREE.CanvasTexture(this.monitorCompositeCanvas);
    this.monitorTex.minFilter = THREE.LinearFilter;

    // Wall Clock dynamic canvas
    this.wallClockCanvas = document.createElement("canvas");
    this.wallClockCanvas.width = 256;
    this.wallClockCanvas.height = 256;
    this.wallClockTex = new THREE.CanvasTexture(this.wallClockCanvas);

    // Desk Clock dynamic canvas
    this.deskClockCanvas = document.createElement("canvas");
    this.deskClockCanvas.width = 256;
    this.deskClockCanvas.height = 128;
    this.deskClockTex = new THREE.CanvasTexture(this.deskClockCanvas);

    // High-res realistic Window Skyline canvas (1024x768)
    this.windowCanvas = document.createElement("canvas");
    this.windowCanvas.width = 1024;
    this.windowCanvas.height = 768;
    this.windowTex = new THREE.CanvasTexture(this.windowCanvas);

    // Mirror canvas
    this.mirrorCanvas = document.createElement("canvas");
    this.mirrorCanvas.width = 256;
    this.mirrorCanvas.height = 512;
    this.mirrorTex = new THREE.CanvasTexture(this.mirrorCanvas);

    // Preload photorealistic ghost face for Mirror & Wardrobe
    this.ghostFaceImg = new Image();
    this.ghostFaceImg.onload = () => {
      this._renderMirror();
    };
    this.ghostFaceImg.src = "./assets/ghost_face.jpg";

    // Hallway Painting canvas
    this.paintingCanvas = document.createElement("canvas");
    this.paintingCanvas.width = 256;
    this.paintingCanvas.height = 320;
    this.paintingTex = new THREE.CanvasTexture(this.paintingCanvas);

    // Old CRT TV dynamic canvas
    this.tvCanvas = document.createElement("canvas");
    this.tvCanvas.width = 256;
    this.tvCanvas.height = 192;
    this.tvTex = new THREE.CanvasTexture(this.tvCanvas);

    // Wall Poster dynamic canvas
    this.posterCanvas = document.createElement("canvas");
    this.posterCanvas.width = 256;
    this.posterCanvas.height = 360;
    this.posterTex = new THREE.CanvasTexture(this.posterCanvas);

    // Bathroom Mirror dynamic canvas
    this.bathMirrorCanvas = document.createElement("canvas");
    this.bathMirrorCanvas.width = 256;
    this.bathMirrorCanvas.height = 256;
    this.bathMirrorTex = new THREE.CanvasTexture(this.bathMirrorCanvas);
  }

  _buildLights() {
    this.ambientLight = new THREE.AmbientLight(0x202536, 0.72);
    this.scene.add(this.ambientLight);

    // Monitor glow
    this.monitorLight = new THREE.PointLight(0x4a90d9, 1.35, 7.5, 1.6);
    this.monitorLight.position.set(0, 1.25, -2.55);
    this.scene.add(this.monitorLight);

    // Dim bedroom ceiling bulb
    this.bedroomLight = new THREE.PointLight(0x6e6a78, 0.65, 11.5, 1.6);
    this.bedroomLight.position.set(0, 2.75, 0);
    this.scene.add(this.bedroomLight);

    // Warm standing lamp accent light (SW area)
    this.floorLampLight = new THREE.PointLight(0xd99b52, 0.42, 5.2, 1.8);
    this.floorLampLight.position.set(-3.85, 1.72, -1.45);
    this.scene.add(this.floorLampLight);

    // Hallway flickering fluorescent lights (5 fixtures spaced along the 30m 3x corridor!)
    this.hallwayLights = [];
    this.tubeMats = [];
    this.flickerTimers = [];
    const tubeGeo = new THREE.BoxGeometry(0.14, 0.06, 1.15);
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.7 });

    [7.0, 13.0, 19.0, 25.0, 31.0].forEach((hz, idx) => {
      const pl = new THREE.PointLight(0xb8c8d8, 0.9, 9.5, 1.65);
      pl.position.set(0, 2.78, hz);
      this.scene.add(pl);
      this.hallwayLights.push(pl);

      const tMat = new THREE.MeshBasicMaterial({ color: 0xdceeff });
      this.tubeMats.push(tMat);
      this.flickerTimers.push(0.15 + idx * 0.14);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 1.28), housingMat);
      housing.position.set(0, 2.97, hz);
      const tube = new THREE.Mesh(tubeGeo, tMat);
      tube.position.set(0, 2.93, hz);
      this.scene.add(housing, tube);
    });
    this.hallwayLight = this.hallwayLights[0];
    this.hallwayLight2 = this.hallwayLights[1];
    this.tubeMat1 = this.tubeMats[0];
    this.tubeMat2 = this.tubeMats[1];

    // Extra Room Lights (Bathroom, Storage, Spare Room, Kitchen, Laundry, Entrance)
    this.entranceLight = new THREE.PointLight(0x525868, 0.45, 5.5, 1.8);
    this.entranceLight.position.set(0, 2.6, 32.7);
    this.scene.add(this.entranceLight);

    this.kitchenLight = new THREE.PointLight(0xa38b6d, 0.75, 6.5, 1.7);
    this.kitchenLight.position.set(-2.8, 2.65, 26.8);
    this.scene.add(this.kitchenLight);

    this.bathLight = new THREE.PointLight(0x9ec9d9, 0.72, 6.0, 1.7);
    this.bathLight.position.set(2.8, 2.65, 9.5);
    this.scene.add(this.bathLight);

    this.storageLight = new THREE.PointLight(0xb5894c, 0.55, 5.8, 1.8);
    this.storageLight.position.set(-2.8, 2.65, 15.1);
    this.scene.add(this.storageLight);

    this.spareLight = new THREE.PointLight(0x6d7085, 0.52, 6.5, 1.8);
    this.spareLight.position.set(3.1, 2.65, 22.0);
    this.scene.add(this.spareLight);

    this.laundryLight = new THREE.PointLight(0x8899ad, 0.65, 5.5, 1.8);
    this.laundryLight.position.set(2.6, 2.65, 30.1);
    this.scene.add(this.laundryLight);

    // Morning sunlight (off initially)
    this.sunLight = new THREE.DirectionalLight(0xffd79a, 0);
    this.sunLight.position.set(-8, 5, 1);
    this.scene.add(this.sunLight);
  }

  _addBox(w, h, d, x, y, z, mat, collide = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    if (collide) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2
      });
    }
    return mesh;
  }

  _registerInteractable(mesh, id, labelKey) {
    mesh.userData.interactId = id;
    mesh.userData.labelKey = labelKey;
    this.interactables.push(mesh);
  }

  _buildArchitecture() {
    const floorMat = new THREE.MeshStandardMaterial({ map: this.floorTex, roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ map: this.wallTex, roughness: 0.92 });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x181920, roughness: 0.95 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.8 });

    // --- EXPANDED BEDROOM (x: -4.4..4.4, z: -3.4..3.4) ---
    this._addBox(8.8, 0.1, 6.8, 0, -0.05, 0, floorMat);
    this._addBox(8.8, 0.1, 6.8, 0, 3.05, 0, ceilingMat);
    // North wall
    this._addBox(8.8, 3.0, 0.15, 0, 1.5, -3.45, wallMat);
    // East wall
    this._addBox(0.15, 3.0, 6.8, 4.45, 1.5, 0, wallMat);
    // West wall (split around large window x=-4.45, z=-1.3..1.1, y=0.95..2.35)
    this._addBox(0.15, 3.0, 2.1, -4.45, 1.5, -2.35, wallMat);
    this._addBox(0.15, 3.0, 2.3, -4.45, 1.5, 2.25, wallMat);
    this._addBox(0.15, 0.95, 2.4, -4.45, 0.475, -0.1, wallMat);
    this._addBox(0.15, 0.65, 2.4, -4.45, 2.675, -0.1, wallMat);
    // Window frame & glass backdrop
    this._addBox(0.22, 0.08, 2.45, -4.42, 0.95, -0.1, trimMat);
    this._addBox(0.22, 0.08, 2.45, -4.42, 2.35, -0.1, trimMat);
    this._addBox(0.06, 1.4, 0.06, -4.42, 1.65, -0.1, trimMat);

    const windowMat = new THREE.MeshBasicMaterial({ map: this.windowTex });
    this.windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.85), windowMat);
    this.windowMesh.position.set(-4.95, 1.65, -0.1);
    this.windowMesh.rotation.y = Math.PI / 2;
    this.scene.add(this.windowMesh);
    this._registerInteractable(this.windowMesh, "window", "interact_window");

    // South wall with doorway at x: -0.6..0.6, y: 0..2.25
    this._addBox(3.8, 3.0, 0.15, -2.5, 1.5, 3.45, wallMat);
    this._addBox(3.8, 3.0, 0.15, 2.5, 1.5, 3.45, wallMat);
    this._addBox(1.2, 0.75, 0.15, 0, 2.625, 3.45, wallMat);

    // Bedroom Door (hinged at x = -0.6, z = 3.45)
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-0.6, 0, 3.45);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.75 });
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.24, 0.08), doorMat);
    doorMesh.position.set(0.59, 1.12, 0);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xb89b5e, metalness: 0.7, roughness: 0.3 })
    );
    knob.position.set(1.04, 1.05, -0.07);
    const knob2 = knob.clone();
    knob2.position.z = 0.07;
    this.doorPivot.add(doorMesh, knob, knob2);
    this.scene.add(this.doorPivot);
    this._registerInteractable(doorMesh, "door", "interact_door_open");
    this.doorMesh = doorMesh;

    // --- 3X LONG HALLWAY (x: -1.1..1.1, z: 3.45..33.45 = 30 meters!) ---
    this._addBox(2.2, 0.1, 30.0, 0, -0.05, 18.45, floorMat);
    this._addBox(2.2, 0.1, 30.0, 0, 3.05, 18.45, ceilingMat);

    // Hallway East wall (openings: Bathroom 8.5..10.5, Spare Room 20.5..22.5, Laundry 29.0..31.0)
    this._addBox(0.15, 3.0, 5.05, 1.15, 1.5, 5.975, wallMat);
    this._addBox(0.15, 0.65, 2.0, 1.15, 2.675, 9.5, wallMat);
    this._addBox(0.15, 3.0, 10.0, 1.15, 1.5, 15.5, wallMat);
    this._addBox(0.15, 0.65, 2.0, 1.15, 2.675, 21.5, wallMat);
    this._addBox(0.15, 3.0, 6.5, 1.15, 1.5, 25.75, wallMat);
    this._addBox(0.15, 0.65, 2.0, 1.15, 2.675, 30.0, wallMat);
    this._addBox(0.15, 3.0, 2.45, 1.15, 1.5, 32.225, wallMat);

    // Hallway West wall (openings: Storage 14.0..16.0, Kitchen 25.5..27.7)
    this._addBox(0.15, 3.0, 10.55, -1.15, 1.5, 8.725, wallMat);
    this._addBox(0.15, 0.65, 2.0, -1.15, 2.675, 15.0, wallMat);
    this._addBox(0.15, 3.0, 9.5, -1.15, 1.5, 20.75, wallMat);
    this._addBox(0.15, 0.65, 2.2, -1.15, 2.675, 26.6, wallMat);
    this._addBox(0.15, 3.0, 5.75, -1.15, 1.5, 30.575, wallMat);

    // Hallway South end (Front Door at z = 33.45)
    this._addBox(2.2, 3.0, 0.15, 0, 1.5, 33.5, wallMat);
    const frontDoorMat = new THREE.MeshStandardMaterial({ color: 0x242830, metalness: 0.45, roughness: 0.6 });
    this._addBox(1.25, 2.25, 0.1, 0, 1.125, 33.38, frontDoorMat);

    const tileMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.7 });
    const bathTileMat = new THREE.MeshStandardMaterial({ color: 0x34424a, roughness: 0.55 });

    // --- ROOM 1: BATHROOM (East, x: 1.1..4.5, z: 7.5..11.5) ---
    this._addBox(3.4, 0.1, 4.0, 2.8, -0.05, 9.5, bathTileMat);
    this._addBox(3.4, 0.1, 4.0, 2.8, 3.05, 9.5, ceilingMat);
    this._addBox(3.4, 3.0, 0.15, 2.8, 1.5, 7.45, bathTileMat);
    this._addBox(3.4, 3.0, 0.15, 2.8, 1.5, 11.55, bathTileMat);
    this._addBox(0.15, 3.0, 4.0, 4.55, 1.5, 9.5, bathTileMat);

    // --- ROOM 2: STORAGE ROOM (West, x: -4.6..-1.1, z: 13.0..17.2) ---
    this._addBox(3.5, 0.1, 4.2, -2.85, -0.05, 15.1, tileMat);
    this._addBox(3.5, 0.1, 4.2, -2.85, 3.05, 15.1, ceilingMat);
    this._addBox(3.5, 3.0, 0.15, -2.85, 1.5, 12.95, wallMat);
    this._addBox(3.5, 3.0, 0.15, -2.85, 1.5, 17.25, wallMat);
    this._addBox(0.15, 3.0, 4.2, -4.65, 1.5, 15.1, wallMat);

    // --- ROOM 3: SPARE / EMPTY ROOM (East, x: 1.1..5.1, z: 19.5..24.5) ---
    this._addBox(4.0, 0.1, 5.0, 3.1, -0.05, 22.0, floorMat);
    this._addBox(4.0, 0.1, 5.0, 3.1, 3.05, 22.0, ceilingMat);
    this._addBox(4.0, 3.0, 0.15, 3.1, 1.5, 19.45, wallMat);
    this._addBox(4.0, 3.0, 0.15, 3.1, 1.5, 24.55, wallMat);
    this._addBox(0.15, 3.0, 5.0, 5.15, 1.5, 22.0, wallMat);

    // --- ROOM 4: KITCHEN (West, x: -4.6..-1.1, z: 24.8..28.8) ---
    this._addBox(3.5, 0.1, 4.0, -2.85, -0.05, 26.8, tileMat);
    this._addBox(3.5, 0.1, 4.0, -2.85, 3.05, 26.8, ceilingMat);
    this._addBox(3.5, 3.0, 0.15, -2.85, 1.5, 24.75, wallMat);
    this._addBox(3.5, 3.0, 0.15, -2.85, 1.5, 28.85, wallMat);
    this._addBox(0.15, 3.0, 4.0, -4.65, 1.5, 26.8, wallMat);

    // --- ROOM 5: LAUNDRY ROOM (East, x: 1.1..4.1, z: 28.2..32.0) ---
    this._addBox(3.0, 0.1, 3.8, 2.6, -0.05, 30.1, tileMat);
    this._addBox(3.0, 0.1, 3.8, 2.6, 3.05, 30.1, ceilingMat);
    this._addBox(3.0, 3.0, 0.15, 2.6, 1.5, 28.15, wallMat);
    this._addBox(3.0, 3.0, 0.15, 2.6, 1.5, 32.05, wallMat);
    this._addBox(0.15, 3.0, 3.8, 4.15, 1.5, 30.1, wallMat);
  }

  _buildBedroomFurniture() {
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.75 });
    const metalDark = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.5, metalness: 0.4 });
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.92 });

    // Desk (wider, against North wall z = -2.95)
    this._addBox(2.1, 0.08, 0.85, 0, 0.76, -2.95, woodDark, true);
    this._addBox(0.08, 0.74, 0.78, -0.98, 0.37, -2.95, metalDark);
    this._addBox(0.08, 0.74, 0.78, 0.98, 0.37, -2.95, metalDark);

    // Monitor Stand + Bezel + Live Screen
    this._addBox(0.24, 0.18, 0.16, 0, 0.88, -3.06, metalDark);
    this._addBox(0.92, 0.62, 0.07, 0, 1.24, -3.04, metalDark);
    const screenMat = new THREE.MeshBasicMaterial({ map: this.monitorTex });
    this.monitorScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.54), screenMat);
    this.monitorScreen.position.set(0, 1.24, -3.0);
    this.scene.add(this.monitorScreen);
    this._registerInteractable(this.monitorScreen, "monitor", "interact_monitor");

    // Keyboard & Mouse + lived-in desk props
    this._addBox(0.46, 0.03, 0.16, -0.05, 0.815, -2.74, metalDark);
    this._addBox(0.07, 0.03, 0.11, 0.32, 0.815, -2.74, metalDark);

    // PC Tower under right side of desk with glowing power LED
    this._addBox(0.24, 0.48, 0.46, 0.72, 0.24, -2.92, metalDark);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.015, 0.01),
      new THREE.MeshBasicMaterial({ color: 0x38e27c })
    );
    led.position.set(0.72, 0.42, -2.685);
    this.scene.add(led);

    // Trash Can beside desk
    const trash = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 12), metalDark);
    trash.position.set(1.26, 0.16, -2.92);
    this.scene.add(trash);

    // Cup Ramen & Energy Drink Can on desk
    const ramenCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.038, 0.11, 14),
      new THREE.MeshStandardMaterial({ color: 0xb83025, roughness: 0.6 })
    );
    ramenCup.position.set(-0.78, 0.855, -3.02);
    this.scene.add(ramenCup);

    const energyCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.125, 12),
      new THREE.MeshStandardMaterial({ color: 0x1d6b8c, metalness: 0.6, roughness: 0.3 })
    );
    energyCan.position.set(0.56, 0.86, -2.66);
    this.scene.add(energyCan);

    // Woven Floor Rug under chair & center rug
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x262124, roughness: 0.96 });
    this._addBox(2.5, 0.015, 2.0, 0, 0.008, -1.75, rugMat);
    this._addBox(2.6, 0.015, 2.0, 2.2, 0.008, 1.75, new THREE.MeshStandardMaterial({ color: 0x23252d, roughness: 0.96 }));

    // Window Curtains & Rod (West wall x = -4.34)
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.92 });
    this._addBox(0.04, 0.04, 2.8, -4.34, 2.42, -0.1, metalDark);
    this._addBox(0.08, 1.68, 0.38, -4.34, 1.62, -1.28, curtainMat);
    this._addBox(0.08, 1.68, 0.38, -4.34, 1.62, 1.08, curtainMat);

    // Wall Baseboard Molding (Expanded Bedroom)
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.8 });
    this._addBox(8.7, 0.1, 0.04, 0, 0.05, -3.36, baseMat);
    this._addBox(0.04, 0.1, 6.7, 4.36, 0.05, 0, baseMat);
    this._addBox(0.04, 0.1, 6.7, -4.36, 0.05, 0, baseMat);

    // Light Switch Plate beside Bedroom Door
    const switchMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bc, roughness: 0.5 });
    this._addBox(0.09, 0.14, 0.02, 0.85, 1.25, 3.36, switchMat);

    // Chair
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.8 });
    const chairSeat = this._addBox(0.55, 0.09, 0.55, 0, 0.48, -2.08, chairMat, false);
    this._addBox(0.55, 0.62, 0.09, 0, 0.82, -1.83, chairMat);
    this._addBox(0.08, 0.45, 0.08, 0, 0.24, -2.08, metalDark);
    this._registerInteractable(chairSeat, "chair", "interact_chair");

    // Desk Clock
    const deskClockBody = this._addBox(0.26, 0.14, 0.09, 0.72, 0.87, -2.92, metalDark);
    const deskClockFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.1),
      new THREE.MeshBasicMaterial({ map: this.deskClockTex })
    );
    deskClockFace.position.set(0.72, 0.87, -2.87);
    this.scene.add(deskClockFace);
    this._registerInteractable(deskClockBody, "desk_clock", "interact_desk_clock");
    this._registerInteractable(deskClockFace, "desk_clock", "interact_desk_clock");

    // Wall Clock (East Wall x = 4.35)
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24), metalDark);
    clockRim.rotation.z = Math.PI / 2;
    clockRim.position.set(4.35, 2.05, -1.05);
    this.scene.add(clockRim);

    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.25, 24),
      new THREE.MeshBasicMaterial({ map: this.wallClockTex })
    );
    clockFace.rotation.y = -Math.PI / 2;
    clockFace.position.set(4.315, 2.05, -1.05);
    this.scene.add(clockFace);
    this._registerInteractable(clockFace, "wall_clock", "interact_wall_clock");

    // Full-length Mirror (East Wall x = 4.35)
    this._addBox(0.06, 1.78, 0.86, 4.35, 1.3, 0.35, woodDark);
    const mirrorFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.66),
      new THREE.MeshBasicMaterial({ map: this.mirrorTex })
    );
    mirrorFace.rotation.y = -Math.PI / 2;
    mirrorFace.position.set(4.315, 1.3, 0.35);
    this.scene.add(mirrorFace);
    this._registerInteractable(mirrorFace, "mirror", "interact_mirror");

    // Bed + Nightstand + Bedside Lamp (SW corner)
    this._addBox(1.6, 0.35, 2.2, -3.25, 0.175, 2.15, woodDark, true);
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.9 });
    this._addBox(1.52, 0.22, 2.12, -3.25, 0.44, 2.15, mattressMat);
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0x454954, roughness: 0.9 });
    this._addBox(0.76, 0.14, 0.38, -3.25, 0.6, 2.9, pillowMat);

    // Nightstand beside bed
    this._addBox(0.55, 0.56, 0.52, -2.05, 0.28, 2.95, woodDark, true);
    const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0x9c8b70, roughness: 0.85, emissive: 0x2e2112 });
    const nLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 10), metalDark);
    nLampBase.position.set(-2.05, 0.66, 2.95);
    const nLampShade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 12, 1, true), lampShadeMat);
    nLampShade.position.set(-2.05, 0.82, 2.95);
    this.scene.add(nLampBase, nLampShade);

    // --- NEW FURNITURE & ANOMALY 1: PLUSH DOLL ON BED ---
    this.dollGroup = new THREE.Group();
    this.dollGroup.position.set(-3.25, 0.66, 2.55);
    const bearMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.95 });
    const bearBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), bearMat);
    bearBody.scale.set(1, 1.15, 0.85);
    bearBody.position.y = 0.08;
    this.dollGroup.add(bearBody);

    this.dollHead = new THREE.Group();
    this.dollHead.position.y = 0.25;
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), bearMat);
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bearMat);
    earL.position.set(-0.075, 0.08, 0);
    const earR = earL.clone();
    earR.position.x = 0.075;
    this.dollEyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const dEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), this.dollEyeMat);
    dEyeL.position.set(-0.035, 0.015, -0.09);
    const dEyeR = dEyeL.clone();
    dEyeR.position.x = 0.035;
    this.dollHead.add(headBall, earL, earR, dEyeL, dEyeR);
    this.dollGroup.add(this.dollHead);
    this.scene.add(this.dollGroup);
    this._registerInteractable(headBall, "doll", "interact_doll");
    this._registerInteractable(bearBody, "doll", "interact_doll");

    // --- NEW FURNITURE: PLUSH SOFA + COFFEE TABLE (SE area) ---
    this._addBox(0.85, 0.42, 1.9, 3.85, 0.21, 1.85, fabricMat, true);
    this._addBox(0.22, 0.78, 1.9, 4.18, 0.56, 1.85, fabricMat);
    this._addBox(0.85, 0.56, 0.2, 3.85, 0.35, 0.92, fabricMat);
    this._addBox(0.85, 0.56, 0.2, 3.85, 0.35, 2.78, fabricMat);
    // Coffee table
    this._addBox(0.65, 0.06, 1.15, 2.72, 0.4, 1.85, woodDark, true);
    this._addBox(0.05, 0.38, 0.05, 2.45, 0.19, 1.35, metalDark);
    this._addBox(0.05, 0.38, 0.05, 2.98, 0.19, 1.35, metalDark);
    this._addBox(0.05, 0.38, 0.05, 2.45, 0.19, 2.35, metalDark);
    this._addBox(0.05, 0.38, 0.05, 2.98, 0.19, 2.35, metalDark);

    // --- NEW FURNITURE & ANOMALY 2: TV STAND + OLD CRT TV (South-East wall) ---
    this._addBox(1.15, 0.52, 0.48, 2.35, 0.26, 3.1, woodDark, true);
    const tvBody = this._addBox(0.76, 0.58, 0.44, 2.35, 0.81, 3.08, metalDark);
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.46),
      new THREE.MeshBasicMaterial({ map: this.tvTex })
    );
    tvScreen.rotation.y = Math.PI;
    tvScreen.position.set(2.35, 0.81, 2.855);
    this.scene.add(tvScreen);
    this._registerInteractable(tvScreen, "tv", "interact_tv");
    this._registerInteractable(tvBody, "tv", "interact_tv");

    // --- NEW FURNITURE & ANOMALY 3: WALL POSTER (North wall) ---
    const posterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 1.08),
      new THREE.MeshBasicMaterial({ map: this.posterTex })
    );
    posterMesh.position.set(-2.05, 1.72, -3.36);
    this.scene.add(posterMesh);
    this._registerInteractable(posterMesh, "poster", "interact_poster");

    // --- NEW FURNITURE: POTTED PLANT, STANDING FLOOR LAMP, AIR CONDITIONER ---
    const potMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0x6e3a28, roughness: 0.85 })
    );
    potMesh.position.set(-1.62, 0.16, -3.02);
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 1),
      new THREE.MeshStandardMaterial({ color: 0x203b22, roughness: 0.9 })
    );
    foliage.position.set(-1.62, 0.52, -3.02);
    this.scene.add(potMesh, foliage);

    // Tall Standing Floor Lamp
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.65, 8), metalDark);
    fPole.position.set(-3.95, 0.825, -1.45);
    const fShade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 14, 1, true), lampShadeMat);
    fShade.position.set(-3.95, 1.7, -1.45);
    this.scene.add(fPole, fShade);

    // Wall-mounted Air Conditioner
    this._addBox(0.95, 0.28, 0.24, 1.85, 2.52, -3.26, new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.45 }));

    // --- NEW FURNITURE & ANOMALY 4: CEILING FAN ---
    this.ceilingFan = new THREE.Group();
    this.ceilingFan.position.set(0, 2.86, 0);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 14), metalDark);
    this.ceilingFan.add(fanHub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 0.14), woodDark);
      const ang = (b / 4) * Math.PI * 2;
      blade.position.set(Math.cos(ang) * 0.48, -0.02, Math.sin(ang) * 0.48);
      blade.rotation.y = -ang;
      this.ceilingFan.add(blade);
    }
    this.scene.add(this.ceilingFan);
    this._registerInteractable(fanHub, "fan", "interact_fan");

    // --- NEW ANOMALY 5: BLOODY FOOTPRINTS TRAIL FROM DOOR TO BEHIND CHAIR ---
    this.footprintsGroup = new THREE.Group();
    const fpMat = new THREE.MeshBasicMaterial({ color: 0x5c060c, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -0.14 : 0.14;
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.28), fpMat);
      fp.rotation.x = -Math.PI / 2;
      fp.position.set(side, 0.015, 2.9 - i * 0.6);
      this.footprintsGroup.add(fp);
      this._registerInteractable(fp, "footprints", "interact_footprints");
    }
    this.footprintsGroup.visible = false;
    this.scene.add(this.footprintsGroup);

    // Bookshelf (NW corner)
    const shelfMesh = this._addBox(0.55, 1.9, 1.1, -4.02, 0.95, -2.65, woodDark, true);
    this._registerInteractable(shelfMesh, "shelf", "interact_shelf");
    this.booksGroup = new THREE.Group();
    this.booksGroup.position.set(-3.88, 1.2, -2.65);
    const bookColors = [0x6e2b2b, 0x2b456e, 0x3b5938, 0x6e5c2b, 0x4d345c];
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.26, 0.08),
        new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.8 })
      );
      b.position.set(0, 0, -0.32 + i * 0.12);
      this.booksGroup.add(b);
    }
    this.scene.add(this.booksGroup);

    // Tall Double-Door Wooden Wardrobe (NE corner)
    this._buildWardrobe(woodDark);

    // Revolver on Desk (hidden until Gun Decision Phase)
    this.revolverGroup = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0.85, roughness: 0.28 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x3d2416, roughness: 0.7 });
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.22), gunMetal);
    barrel.position.set(0, 0.04, -0.06);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 12), gunMetal);
    cyl.rotation.x = Math.PI / 2;
    cyl.position.set(0, 0.035, 0.02);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.06), gripMat);
    grip.position.set(0, -0.01, 0.08);
    grip.rotation.x = 0.35;
    const gunHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, 0.32),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.revolverGroup.add(barrel, cyl, grip, gunHitbox);
    this.revolverGroup.position.set(-0.66, 0.84, -2.78);
    this.revolverGroup.rotation.y = 0.55;
    this.revolverGroup.visible = false;
    this.scene.add(this.revolverGroup);
    this._registerInteractable(gunHitbox, "gun", "interact_gun");
  }

  _buildWardrobe(woodDark) {
    const wx = 3.55;
    const wz = -2.94;
    const innerDark = new THREE.MeshStandardMaterial({ color: 0x0c0a0b, roughness: 0.95 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb89b5e, metalness: 0.75, roughness: 0.3 });

    // Cabinet shell (back, left, right, top, bottom) + collider
    this._addBox(1.18, 2.15, 0.08, wx, 1.075, wz - 0.32, woodDark);
    this._addBox(0.07, 2.15, 0.68, wx - 0.56, 1.075, wz, woodDark);
    this._addBox(0.07, 2.15, 0.68, wx + 0.56, 1.075, wz, woodDark);
    this._addBox(1.24, 0.09, 0.74, wx, 2.18, wz, woodDark);
    this._addBox(1.18, 0.08, 0.68, wx, 0.04, wz, woodDark);
    this.colliders.push({ minX: wx - 0.62, maxX: wx + 0.62, minZ: wz - 0.38, maxZ: wz + 0.38 });

    // Dark interior backing
    this._addBox(1.06, 2.04, 0.02, wx, 1.08, wz - 0.26, innerDark);

    // Hanging clothes rod + coats inside
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 1.04, 8),
      brassMat
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(wx, 1.88, wz - 0.04);
    this.scene.add(rod);

    const coatColors = [0x222630, 0x3b2c26, 0x1d2620, 0x2d2433];
    coatColors.forEach((col, i) => {
      const coat = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.92, 0.34),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })
      );
      coat.position.set(wx - 0.38 + i * 0.25, 1.38, wz - 0.04);
      this.scene.add(coat);
    });

    // Dream anomaly entity hiding inside the wardrobe between the coats
    this.wardrobeEntity = new THREE.Group();
    this.wardrobeScaryTex = new THREE.TextureLoader().load("./assets/ghost_face.jpg");
    const cuteCanvas = document.createElement("canvas");
    cuteCanvas.width = 256;
    cuteCanvas.height = 256;
    const cctx = cuteCanvas.getContext("2d");
    cctx.fillStyle = "#fff0f6";
    cctx.fillRect(0, 0, 256, 256);
    drawCuteGhostOnCtx(cctx, 128, 140, 0.85);
    this.wardrobeCuteTex = new THREE.CanvasTexture(cuteCanvas);

    this.wardrobeFaceMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshBasicMaterial({ map: this.wardrobeScaryTex, transparent: true, opacity: 0.96 })
    );
    this.wardrobeFaceMesh.position.set(wx, 1.56, wz + 0.14);
    const wGlow = new THREE.PointLight(0xcc1826, 0.75, 2.0);
    wGlow.position.set(wx, 1.56, wz + 0.34);
    this.wardrobeEntity.add(this.wardrobeFaceMesh, wGlow);
    this.wardrobeEntity.visible = false;
    this.scene.add(this.wardrobeEntity);

    // Left & Right hinged doors
    this.wardrobeLeftPivot = new THREE.Group();
    this.wardrobeLeftPivot.position.set(wx - 0.54, 0, wz + 0.34);
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.53, 2.04, 0.05), woodDark);
    leftDoor.position.set(0.265, 1.08, 0);
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.05), brassMat);
    handleL.position.set(0.47, 1.08, 0.04);
    this.wardrobeLeftPivot.add(leftDoor, handleL);
    this.scene.add(this.wardrobeLeftPivot);

    this.wardrobeRightPivot = new THREE.Group();
    this.wardrobeRightPivot.position.set(wx + 0.54, 0, wz + 0.34);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.53, 2.04, 0.05), woodDark);
    rightDoor.position.set(-0.265, 1.08, 0);
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.05), brassMat);
    handleR.position.set(-0.47, 1.08, 0.04);
    this.wardrobeRightPivot.add(rightDoor, handleR);
    this.scene.add(this.wardrobeRightPivot);

    this.wardrobeDoorMeshes = [leftDoor, rightDoor];
    this._registerInteractable(leftDoor, "wardrobe", "interact_wardrobe_open");
    this._registerInteractable(rightDoor, "wardrobe", "interact_wardrobe_open");
  }

  setWardrobeOpen(open) {
    this.wardrobeOpen = open;
    const isAnomaly = this.anomalies.wardrobe === "entity";
    this.wardrobeTargetAngle = open ? 1.75 : isAnomaly ? 0.24 : 0;
    const key = open ? "interact_wardrobe_close" : "interact_wardrobe_open";
    if (this.wardrobeDoorMeshes) {
      this.wardrobeDoorMeshes.forEach((m) => (m.userData.labelKey = key));
    }
  }

  _buildHallwayAndKitchen() {
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x291e16, roughness: 0.8 });
    const counterMat = new THREE.MeshStandardMaterial({ color: 0x30333a, roughness: 0.65 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x454a54, metalness: 0.6, roughness: 0.35 });
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.35 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x6b5239, roughness: 0.92 });

    // Hallway Framed Paintings along the 30m corridor
    for (const pz of [6.85, 16.8, 25.5]) {
      this._addBox(0.05, 0.95, 0.75, 1.07, 1.65, pz, woodDark);
      const paintingFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.66, 0.86),
        new THREE.MeshBasicMaterial({ map: this.paintingTex })
      );
      paintingFace.rotation.y = -Math.PI / 2;
      paintingFace.position.set(1.04, 1.65, pz);
      this.scene.add(paintingFace);
      this._registerInteractable(paintingFace, "painting", "interact_painting");
    }

    // --- BATHROOM FURNITURE (x: 1.1..4.5, z: 7.5..11.5) ---
    // Bathtub along East wall
    this._addBox(0.95, 0.58, 2.0, 3.95, 0.29, 9.5, porcelainMat, true);
    // Toilet (North-East)
    this._addBox(0.45, 0.44, 0.58, 2.3, 0.22, 7.95, porcelainMat, true);
    this._addBox(0.44, 0.45, 0.22, 2.3, 0.62, 7.72, porcelainMat);
    // Sink + Foggy Bathroom Mirror (South wall of bathroom)
    this._addBox(0.75, 0.85, 0.52, 2.6, 0.425, 11.15, porcelainMat, true);
    const bathMirror = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.82),
      new THREE.MeshBasicMaterial({ map: this.bathMirrorTex })
    );
    bathMirror.rotation.y = Math.PI;
    bathMirror.position.set(2.6, 1.52, 11.42);
    this.scene.add(bathMirror);
    this._registerInteractable(bathMirror, "bath_mirror", "interact_bath_mirror");

    // --- STORAGE ROOM FURNITURE (x: -4.6..-1.1, z: 13.0..17.2) ---
    this._addBox(0.65, 1.9, 2.2, -4.2, 0.95, 15.1, metalMat, true);
    this.storageBoxesGroup = new THREE.Group();
    this.storageBoxesGroup.position.set(-2.9, 0.3, 16.2);
    for (let i = 0; i < 4; i++) {
      const bx = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.52), boxMat);
      bx.position.set((i % 2) * 0.58 - 0.28, Math.floor(i / 2) * 0.46, 0);
      this.storageBoxesGroup.add(bx);
      this._registerInteractable(bx, "storage", "interact_storage");
    }
    this.scene.add(this.storageBoxesGroup);

    // --- SPARE / EMPTY ROOM FURNITURE (x: 1.1..5.1, z: 19.5..24.5) ---
    this.spareChair = new THREE.Group();
    this.spareChair.position.set(3.6, 0, 22.8);
    const scSeat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), woodDark);
    scSeat.position.y = 0.48;
    const scBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.06), woodDark);
    scBack.position.set(0, 0.78, -0.22);
    this.spareChair.add(scSeat, scBack);
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.05), woodDark);
      leg.position.set(lx, 0.24, lz);
      this.spareChair.add(leg);
    }
    this.scene.add(this.spareChair);
    this._registerInteractable(scSeat, "spare_room", "interact_spare_room");
    this._registerInteractable(scBack, "spare_room", "interact_spare_room");

    // --- KITCHEN FURNITURE (x: -4.6..-1.1, z: 24.8..28.8) ---
    this._addBox(0.85, 0.9, 2.4, -4.15, 0.45, 27.1, counterMat, true);
    this._addBox(0.46, 0.03, 0.56, -4.1, 0.91, 27.75, metalMat);
    this._addBox(0.04, 0.22, 0.04, -4.38, 1.02, 27.75, metalMat);
    this._addBox(0.16, 0.03, 0.03, -4.3, 1.12, 27.75, metalMat);
    // Fridge
    this._addBox(0.85, 2.0, 0.85, -4.15, 1.0, 25.35, new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.4 }), true);

    // Ramen Pot on Stove
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.14, 16), metalMat);
    pot.position.set(-4.08, 0.98, 26.75);
    this.scene.add(pot);
    this._registerInteractable(pot, "ramen", "interact_ramen");

    this.stoveGlow = new THREE.PointLight(0xff5e1a, 0, 3.2);
    this.stoveGlow.position.set(-4.08, 1.15, 26.75);
    this.scene.add(this.stoveGlow);

    // --- LAUNDRY ROOM FURNITURE (x: 1.1..4.1, z: 28.2..32.0) ---
    this.washerGroup = new THREE.Group();
    this.washerGroup.position.set(3.5, 0.46, 30.1);
    const washerBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.76), porcelainMat);
    this.washerWindowMat = new THREE.MeshBasicMaterial({ color: 0x181c22 });
    const washerDoor = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), this.washerWindowMat);
    washerDoor.rotation.y = -Math.PI / 2;
    washerDoor.position.set(-0.39, 0.02, 0);
    this.washerGroup.add(washerBody, washerDoor);
    this.scene.add(this.washerGroup);
    this.colliders.push({ minX: 3.08, maxX: 3.92, minZ: 29.68, maxZ: 30.52 });
    this._registerInteractable(washerBody, "washer", "interact_washer");
    this._registerInteractable(washerDoor, "washer", "interact_washer");

    // --- FRONT ENTRANCE (z = 33.45) ---
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.9 });
    this.deliveryBag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.22), bagMat);
    this.deliveryBag.position.set(0.45, 0.18, 32.75);
    this.deliveryBag.visible = false;
    this.scene.add(this.deliveryBag);
    this._registerInteractable(this.deliveryBag, "delivery", "interact_delivery");

    this._addBox(0.32, 0.55, 0.85, -0.92, 0.275, 32.7, woodDark);
    const slipperMat = new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: 0.9 });
    this._addBox(0.11, 0.05, 0.24, -0.35, 0.025, 32.85, slipperMat);
    this._addBox(0.11, 0.05, 0.24, -0.18, 0.025, 32.88, slipperMat);
  }

  applyLoopState(isDream, day, anomalies, babyMode = false) {
    this.anomalies = anomalies;
    this.morningMode = false;
    this.babyMode = babyMode;
    this.clockTimeSec = (1 + day) * 3600 + (10 + Math.floor(Math.random() * 35)) * 60;
    this.setGunVisible(false);
    this.setDeliveryVisible(false);
    this.setStoveActive(false);
    this.setDoorState(false, false);

    if (babyMode) {
      // Bright, warm, cozy lighting everywhere!
      this.ambientLight.color.setHex(0xfff4e2);
      this.ambientLight.intensity = 1.55;
      this.bedroomLight.color.setHex(0xfff5e4);
      this.bedroomLight.intensity = 1.35;
      this.hallwayLights.forEach((pl, i) => {
        pl.color.setHex(0xfff6e8);
        pl.intensity = 1.35;
        this.tubeMats[i].color.setHex(0xfffdf5);
      });
      this.entranceLight.intensity = 1.1;
      this.kitchenLight.intensity = 1.25;
      if (this.bathLight) this.bathLight.intensity = 1.25;
      if (this.storageLight) this.storageLight.intensity = 1.15;
      if (this.spareLight) this.spareLight.intensity = 1.15;
      if (this.laundryLight) this.laundryLight.intensity = 1.2;
      this.sunLight.intensity = 0.6;
    } else {
      // Eerie dark night lighting
      this.ambientLight.color.setHex(0x202536);
      this.ambientLight.intensity = 0.72;
      this.bedroomLight.color.setHex(0x6e6a78);
      this.bedroomLight.intensity = 0.65;
      this.hallwayLights.forEach((pl) => {
        pl.color.setHex(0xb8c8d8);
        pl.intensity = 0.9;
      });
      this.entranceLight.intensity = 0.45;
      this.kitchenLight.intensity = 0.75;
      if (this.bathLight) this.bathLight.intensity = 0.72;
      if (this.storageLight) this.storageLight.intensity = 0.55;
      if (this.spareLight) this.spareLight.intensity = 0.52;
      if (this.laundryLight) this.laundryLight.intensity = 0.65;
      this.sunLight.intensity = 0;
    }

    // Shelf anomaly
    if (this.booksGroup) {
      this.booksGroup.rotation.z = anomalies.shelf === "upside_down" ? Math.PI : 0;
    }

    // Wardrobe anomaly (cute ghost in babyMode, scary ghost otherwise)
    if (this.wardrobeEntity) {
      this.wardrobeEntity.visible = anomalies.wardrobe === "entity";
      if (this.wardrobeFaceMesh) {
        this.wardrobeFaceMesh.material.map = babyMode ? this.wardrobeCuteTex : this.wardrobeScaryTex;
        this.wardrobeFaceMesh.material.needsUpdate = true;
      }
    }
    this.setWardrobeOpen(false);

    // New anomalies state
    if (this.footprintsGroup) {
      this.footprintsGroup.visible = anomalies.footprints === "blood";
    }
    if (this.dollEyeMat) {
      this.dollEyeMat.color.setHex(anomalies.doll === "staring" ? 0xff1e2d : 0x111111);
    }
    if (this.dollHead && anomalies.doll !== "staring") {
      this.dollHead.rotation.set(0, 0, 0);
    }

    // New room anomalies (Bathroom mirror, Storage floating boxes, Spare room chair, Washer)
    if (this.spareChair) {
      this.spareChair.rotation.y = anomalies.spare_room === "chair_watcher" ? Math.PI * 0.85 : 0;
    }
    if (this.washerWindowMat) {
      this.washerWindowMat.color.setHex(anomalies.washer === "blood_spin" ? 0x9e0b16 : 0x181c22);
    }
    if (this.storageBoxesGroup && anomalies.storage !== "floating_boxes") {
      this.storageBoxesGroup.position.y = 0.3;
    }

    this._renderWindow();
    this._renderMirror();
    this._renderBathMirror();
    this._renderPainting();
    this._renderPoster();
    this._renderTV();
    this._renderClocks();
  }

  setMorningMode() {
    this.morningMode = true;
    this.ambientLight.color.setHex(0xffe6bf);
    this.ambientLight.intensity = 1.45;
    this.bedroomLight.intensity = 0.2;
    this.sunLight.intensity = 2.6;
    this._renderWindow();
  }

  setGunVisible(visible) {
    if (this.revolverGroup) this.revolverGroup.visible = visible;
  }

  setDeliveryVisible(visible) {
    if (this.deliveryBag) this.deliveryBag.visible = visible;
  }

  setStoveActive(active) {
    if (this.stoveGlow) this.stoveGlow.intensity = active ? 2.2 : 0;
  }

  setDoorState(open, locked = false) {
    this.doorOpen = open;
    this.doorLocked = locked;
    this.doorTargetAngle = open ? -Math.PI * 0.52 : 0;
    this.doorMesh.userData.labelKey = locked
      ? "interact_door_locked"
      : open
        ? "interact_door_close"
        : "interact_door_open";
  }

  getFormattedClock(includeSeconds = true) {
    if (this.anomalies.clock === "frozen") return includeSeconds ? "03:66:66" : "03:66";
    const total = Math.floor(Math.abs(this.clockTimeSec)) % 86400;
    const h = String(Math.floor(total / 3600)).padStart(2, "0");
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return includeSeconds ? `${h}:${m}:${s}` : `${h}:${m}`;
  }

  _renderClocks() {
    // Wall Clock
    const ctx = this.wallClockCanvas.getContext("2d");
    ctx.fillStyle = "#e6e2d5";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#111";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const label = this.anomalies.clock === "backwards" ? String(13 - i) : String(i);
      ctx.fillText(label, 128 + Math.cos(ang) * 92, 128 + Math.sin(ang) * 92);
    }

    const t = this.anomalies.clock === "frozen" ? 3 * 3600 + 66 * 60 : this.clockTimeSec;
    const secAng = ((t % 60) / 60) * Math.PI * 2 - Math.PI / 2;
    const minAng = (((t / 60) % 60) / 60) * Math.PI * 2 - Math.PI / 2;
    const hrAng = (((t / 3600) % 12) / 12) * Math.PI * 2 - Math.PI / 2;

    // Hour hand
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(hrAng) * 55, 128 + Math.sin(hrAng) * 55);
    ctx.stroke();

    // Minute hand
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(minAng) * 80, 128 + Math.sin(minAng) * 80);
    ctx.stroke();

    // Second hand
    ctx.strokeStyle = "#c9202c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(secAng) * 92, 128 + Math.sin(secAng) * 92);
    ctx.stroke();
    this.wallClockTex.needsUpdate = true;

    // Desk digital clock (shows ticking HH:MM:SS)
    const dctx = this.deskClockCanvas.getContext("2d");
    dctx.fillStyle = "#08080a";
    dctx.fillRect(0, 0, 256, 128);
    dctx.fillStyle = this.anomalies.clock === "normal" ? "#38e27c" : "#ff2e3d";
    dctx.font = "bold 42px monospace";
    dctx.textAlign = "center";
    dctx.textBaseline = "middle";
    const text =
      this.anomalies.clock === "frozen"
        ? "03:66:66"
        : this.anomalies.clock === "backwards"
          ? this.getFormattedClock(true)
          : this.getFormattedClock(true);
    dctx.fillText(text, 128, 66);
    this.deskClockTex.needsUpdate = true;
  }

  _renderWindow() {
    const ctx = this.windowCanvas.getContext("2d");
    const w = this.windowCanvas.width; // 1024
    const h = this.windowCanvas.height; // 768

    // Helper: draw realistic urban Korean apartment buildings with lit/unlit windows, balconies, rooftop lights
    const drawCityscape = (isMorning, isRedMoon) => {
      // Far horizon silhouette towers
      ctx.fillStyle = isMorning ? "#596a80" : isRedMoon ? "#170609" : "#0b0f1a";
      const farTowers = [
        [20, 260, 120, 508],
        [155, 220, 145, 548],
        [330, 250, 130, 518],
        [490, 200, 155, 568],
        [670, 240, 135, 528],
        [830, 210, 175, 558]
      ];
      farTowers.forEach(([x, y, bw, bh]) => {
        ctx.fillRect(x, y, bw, bh);
        // Rooftop water tank & antenna
        ctx.fillRect(x + bw * 0.35, y - 16, bw * 0.3, 16);
        ctx.fillRect(x + bw * 0.72, y - 34, 3, 34);
        if (!isMorning) {
          // Red aviation warning beacon on tall rooftops
          ctx.fillStyle = "#ff2e3d";
          ctx.beginPath();
          ctx.arc(x + bw * 0.72 + 1.5, y - 35, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isRedMoon ? "#170609" : "#0b0f1a";
        }
      });

      // Mid-ground detailed apartment complexes (아파트)
      const apts = [
        { x: -10, y: 310, w: 230, h: 458, cols: 5, rows: 10 },
        { x: 245, y: 285, w: 250, h: 483, cols: 6, rows: 11 },
        { x: 545, y: 325, w: 215, h: 443, cols: 5, rows: 9 },
        { x: 785, y: 270, w: 250, h: 498, cols: 6, rows: 11 }
      ];

      apts.forEach((b, bIdx) => {
        // Concrete body with subtle side shading
        const bGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
        if (isMorning) {
          bGrad.addColorStop(0, "#757e8a");
          bGrad.addColorStop(1, "#4a515c");
        } else if (isRedMoon) {
          bGrad.addColorStop(0, "#1c090c");
          bGrad.addColorStop(1, "#0d0406");
        } else {
          bGrad.addColorStop(0, "#1b202b");
          bGrad.addColorStop(1, "#10141c");
        }
        ctx.fillStyle = bGrad;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Roof parapet ledge
        ctx.fillStyle = isMorning ? "#8f97a3" : "#0a0c12";
        ctx.fillRect(b.x - 4, b.y, b.w + 8, 10);

        // Apartment window grid (deterministic pseudo-random lit windows)
        const padX = 16;
        const padY = 24;
        const cellW = (b.w - padX * 2) / b.cols;
        const cellH = (b.h - 130) / b.rows;
        for (let r = 0; r < b.rows; r++) {
          for (let c = 0; c < b.cols; c++) {
            const wx = b.x + padX + c * cellW + 4;
            const wy = b.y + padY + r * cellH + 4;
            const ww = cellW - 10;
            const wh = cellH - 10;
            const seed = (bIdx * 97 + r * 31 + c * 17) % 100;

            if (isMorning) {
              ctx.fillStyle = seed % 5 === 0 ? "#ffe5b5" : "#2f3c4f";
            } else if (isRedMoon) {
              ctx.fillStyle = "#080304";
            } else {
              // Realistic 2 AM apartment lighting: ~18% warm amber or cool TV glow
              if (seed < 11) ctx.fillStyle = "#f2c672";
              else if (seed < 17) ctx.fillStyle = "#8bb6e8";
              else ctx.fillStyle = "#0c1018";
            }
            ctx.fillRect(wx, wy, ww, wh);

            // Balcony railing horizontal bars
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(wx, wy + wh * 0.62, ww, 2);
            ctx.fillRect(wx, wy + wh * 0.82, ww, 2);
          }
        }
      });

      // Foreground dark street + wet asphalt sheen
      ctx.fillStyle = isMorning ? "#3c4048" : "#07090e";
      ctx.fillRect(0, 650, w, 118);

      // Utility poles & sagging power lines across foreground
      ctx.strokeStyle = isMorning ? "rgba(35,38,44,0.65)" : "rgba(5,7,10,0.9)";
      ctx.lineWidth = 2.5;
      for (const py of [520, 545, 575]) {
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.quadraticCurveTo(w * 0.5, py + 38, w, py - 10);
        ctx.stroke();
      }
      ctx.fillStyle = "#080a0e";
      ctx.fillRect(110, 440, 14, 328);
      ctx.fillRect(885, 455, 14, 313);

      // Streetlights & volumetric warm halos (only when not red_moon blackout)
      if (!isRedMoon && !isMorning) {
        for (const lx of [185, 512, 845]) {
          // Pole
          ctx.fillStyle = "#10131a";
          ctx.fillRect(lx - 3, 560, 6, 150);
          ctx.fillRect(lx - 3, 560, 24, 4);
          // Volumetric glow halo
          const glow = ctx.createRadialGradient(lx + 18, 568, 3, lx + 18, 568, 95);
          glow.addColorStop(0, "rgba(255, 226, 158, 0.92)");
          glow.addColorStop(0.28, "rgba(245, 190, 105, 0.28)");
          glow.addColorStop(1, "rgba(245, 190, 105, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lx + 18, 568, 95, 0, Math.PI * 2);
          ctx.fill();
          // Wet road reflection pool
          const refl = ctx.createRadialGradient(lx + 18, 695, 4, lx + 18, 695, 65);
          refl.addColorStop(0, "rgba(245, 190, 105, 0.22)");
          refl.addColorStop(1, "rgba(245, 190, 105, 0)");
          ctx.fillStyle = refl;
          ctx.fillRect(lx - 45, 655, 130, 80);
        }
        // Distant convenience store neon glow
        ctx.fillStyle = "rgba(56, 210, 135, 0.55)";
        ctx.fillRect(300, 636, 56, 12);
        ctx.fillStyle = "rgba(220, 65, 75, 0.5)";
        ctx.fillRect(615, 634, 42, 12);
      }
    };

    if (this.morningMode) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#5da8e6");
      grad.addColorStop(0.45, "#f5be84");
      grad.addColorStop(0.85, "#ffe8b8");
      grad.addColorStop(1, "#fff3d4");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Rising morning sun halo
      const sun = ctx.createRadialGradient(710, 210, 18, 710, 210, 180);
      sun.addColorStop(0, "#fffbe6");
      sun.addColorStop(0.35, "rgba(255, 224, 150, 0.55)");
      sun.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(710, 210, 180, 0, Math.PI * 2);
      ctx.fill();

      drawCityscape(true, false);
      this.windowTex.needsUpdate = true;
      return;
    }

    const mode = this.anomalies.window;
    if (mode === "void") {
      ctx.fillStyle = "#010102";
      ctx.fillRect(0, 0, w, h);
      this.windowTex.needsUpdate = true;
      return;
    }

    // Realistic Night Sky + Hazy Clouds
    const isRed = mode === "red_moon";
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, isRed ? "#1a0307" : "#060914");
    sky.addColorStop(0.55, isRed ? "#38070f" : "#0f172a");
    sky.addColorStop(1, isRed ? "#200408" : "#182236");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle stars (only normal)
    if (!isRed) {
      ctx.fillStyle = "rgba(220, 232, 255, 0.55)";
      for (let s = 0; s < 55; s++) {
        ctx.fillRect((s * 193) % w, (s * 71) % 240, 1.8, 1.8);
      }
    }

    // Realistic Cratered Moon (or Blood Eclipse Moon)
    const mx = 740;
    const my = 148;
    const mr = isRed ? 82 : 40;
    const mGlow = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 2.8);
    mGlow.addColorStop(0, isRed ? "rgba(215, 20, 35, 0.55)" : "rgba(210, 225, 250, 0.32)");
    mGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRed ? "#b81220" : "#e3e8f2";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    // Moon craters
    ctx.fillStyle = isRed ? "rgba(60, 0, 8, 0.35)" : "rgba(130, 142, 165, 0.3)";
    ctx.beginPath();
    ctx.arc(mx - mr * 0.25, my - mr * 0.15, mr * 0.22, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.28, my + mr * 0.2, mr * 0.18, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.05, my - mr * 0.32, mr * 0.12, 0, Math.PI * 2);
    ctx.fill();

    drawCityscape(false, isRed);

    // Dream Anomaly: Terrifyingly realistic tall stalker standing under the streetlamp staring UP at your window!
    if (mode === "figure") {
      const fx = 528;
      const fy = 450;
      ctx.fillStyle = "#040406";
      ctx.fillRect(fx - 36, fy + 62, 72, 260);
      // Twisted tilted pale head staring directly into your bedroom
      ctx.save();
      ctx.translate(fx, fy + 26);
      ctx.rotate(0.24);
      ctx.fillStyle = "#c8c5bc";
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#050102";
      ctx.beginPath();
      ctx.ellipse(-9, -4, 6, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(9, -4, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-10, -5, 2.5, 2.5);
      ctx.fillRect(8, -5, 2.5, 2.5);
      ctx.fillStyle = "#050102";
      ctx.beginPath();
      ctx.ellipse(0, 16, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.windowTex.needsUpdate = true;
  }

  _renderMirror() {
    const ctx = this.mirrorCanvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, "#1c222c");
    grad.addColorStop(0.5, "#262e3a");
    grad.addColorStop(1, "#141820");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Faint reflection of room
    ctx.fillStyle = "rgba(74, 144, 217, 0.14)";
    ctx.fillRect(40, 180, 75, 55);

    // Dream anomaly: cute ghost in Baby Mode, scary ghost otherwise
    if (this.anomalies.mirror === "ghost") {
      if (this.babyMode) {
        drawCuteGhostOnCtx(ctx, 128, 220, 0.65);
      } else {
        ctx.fillStyle = "rgba(8, 7, 10, 0.9)";
        ctx.fillRect(68, 220, 120, 290);
        if (this.ghostFaceImg && this.ghostFaceImg.complete && this.ghostFaceImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = 0.92;
          ctx.drawImage(this.ghostFaceImg, 54, 105, 148, 148);
          ctx.restore();
        }
      }
    }

    // Glass sheen
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(180, 512);
    ctx.stroke();

    this.mirrorTex.needsUpdate = true;
  }

  _renderPainting() {
    const ctx = this.paintingCanvas.getContext("2d");
    ctx.fillStyle = "#1e242b";
    ctx.fillRect(0, 0, 256, 320);

    if (this.anomalies.painting === "eyes") {
      ctx.fillStyle = "#0d080a";
      ctx.fillRect(0, 0, 256, 320);
      // Multiple eerie watching eyes
      const eyes = [
        [80, 110],
        [176, 110],
        [128, 185],
        [75, 240],
        [185, 235]
      ];
      for (const [ex, ey] of eyes) {
        ctx.fillStyle = "#e6e2dc";
        ctx.beginPath();
        ctx.ellipse(ex, ey, 22, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#120205";
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Calm faded mountain landscape
      ctx.fillStyle = "#2b3542";
      ctx.fillRect(0, 0, 256, 180);
      ctx.fillStyle = "#1a2129";
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.lineTo(95, 115);
      ctx.lineTo(180, 195);
      ctx.lineTo(256, 130);
      ctx.lineTo(256, 320);
      ctx.lineTo(0, 320);
      ctx.fill();
    }
    this.paintingTex.needsUpdate = true;
  }

  _renderPoster() {
    const ctx = this.posterCanvas.getContext("2d");
    const w = 256;
    const h = 360;
    if (this.anomalies.poster === "cursed") {
      ctx.fillStyle = "#1a0406";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#8a0a14";
      for (let i = 0; i < 18; i++) {
        ctx.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 24, 30 + Math.random() * 120);
      }
      ctx.fillStyle = "#f0e6e6";
      ctx.font = "bold 34px monospace";
      ctx.textAlign = "center";
      ctx.fillText("WAKE UP", w / 2, 130);
      ctx.fillText("WAKE UP", w / 2, 185);
      ctx.fillStyle = "#ff2e3d";
      ctx.font = "bold 22px monospace";
      ctx.fillText("IT IS INSIDE", w / 2, 250);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#101b36");
      grad.addColorStop(1, "#2a1f3d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e8d5a8";
      ctx.beginPath();
      ctx.arc(128, 135, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e5e8f0";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = "center";
      ctx.fillText("MIDNIGHT", 128, 265);
      ctx.font = "14px monospace";
      ctx.fillText("DRIFT // 1999", 128, 295);
    }
    this.posterTex.needsUpdate = true;
  }

  _renderTV() {
    const ctx = this.tvCanvas.getContext("2d");
    const w = 256;
    const h = 192;
    if (this.anomalies.tv !== "static_face") {
      ctx.fillStyle = "#090b0f";
      ctx.fillRect(0, 0, w, h);
      this.tvTex.needsUpdate = true;
      return;
    }

    // Violent white-noise static + flashing cursed face
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const v = Math.floor(Math.random() * 220);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 14 + Math.random() * 35, 2 + Math.random() * 4);
    }
    if (this.babyMode) {
      drawCuteGhostOnCtx(ctx, w / 2, h / 2 + 8, 0.45);
    } else if (this.ghostFaceImg && this.ghostFaceImg.complete && Math.random() < 0.75) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(this.ghostFaceImg, 54, 18, 148, 156);
      ctx.restore();
    }
    ctx.fillStyle = "#ff2e3d";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("DON'T LOOK", w / 2, 174);
    this.tvTex.needsUpdate = true;
  }

  _renderBathMirror() {
    const ctx = this.bathMirrorCanvas.getContext("2d");
    const w = 256;
    const h = 256;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#4e5d66");
    grad.addColorStop(1, "#2a353b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (this.anomalies.bath_mirror === "blood_writing") {
      ctx.fillStyle = "#8a0712";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DON'T", w / 2, 95);
      ctx.fillText("LOOK BACK", w / 2, 138);
      // Dripping streaks
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(45 + i * 18, 145, 3, 25 + (i % 3) * 18);
      }
    }
    this.bathMirrorTex.needsUpdate = true;
  }

  isWalkable(x, z, radius = 0.34) {
    // Union of Bedroom + 30m Hallway + 5 Connected Rooms!
    const inBedroom = x > -4.3 + radius && x < 4.3 - radius && z > -3.3 + radius && z < 3.35 - radius;
    const inDoorway =
      this.doorOpen && x > -0.52 + radius * 0.5 && x < 0.52 - radius * 0.5 && z >= 3.0 && z <= 3.85;
    const inHallway = x > -1.02 + radius && x < 1.02 - radius && z > 3.6 && z < 33.2 - radius;

    // East rooms
    const inBathArch = x >= 0.7 && x <= 1.4 && z > 8.6 + radius * 0.5 && z < 10.4 - radius * 0.5;
    const inBathroom = x > 1.15 && x < 4.4 - radius && z > 7.6 + radius && z < 11.4 - radius;

    const inSpareArch = x >= 0.7 && x <= 1.4 && z > 20.6 + radius * 0.5 && z < 22.4 - radius * 0.5;
    const inSpare = x > 1.15 && x < 5.0 - radius && z > 19.6 + radius && z < 24.4 - radius;

    const inLaundryArch = x >= 0.7 && x <= 1.4 && z > 29.1 + radius * 0.5 && z < 30.9 - radius * 0.5;
    const inLaundry = x > 1.15 && x < 4.0 - radius && z > 28.3 + radius && z < 31.9 - radius;

    // West rooms
    const inStorageArch = x >= -1.4 && x <= -0.7 && z > 14.1 + radius * 0.5 && z < 15.9 - radius * 0.5;
    const inStorage = x > -4.5 + radius && x < -1.15 && z > 13.1 + radius && z < 17.1 - radius;

    const inKitchenArch = x >= -1.4 && x <= -0.7 && z > 25.6 + radius * 0.5 && z < 27.6 - radius * 0.5;
    const inKitchen = x > -4.5 + radius && x < -1.15 && z > 24.9 + radius && z < 28.7 - radius;

    if (
      !(
        inBedroom ||
        inDoorway ||
        inHallway ||
        inBathArch ||
        inBathroom ||
        inSpareArch ||
        inSpare ||
        inLaundryArch ||
        inLaundry ||
        inStorageArch ||
        inStorage ||
        inKitchenArch ||
        inKitchen
      )
    ) {
      return false;
    }

    // Check furniture AABBs
    for (const c of this.colliders) {
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return false;
      }
    }
    return true;
  }

  renderMonitorDesktop(activeApp, mazeCanvas, camCanvas, clockText, pcCorrupted) {
    const ctx = this.monitorCompositeCanvas.getContext("2d");
    const w = 640;
    const h = 440;

    // 1. Windows teal desktop background
    const bg = ctx.createRadialGradient(190, 110, 20, 320, 220, 420);
    bg.addColorStop(0, "#164854");
    bg.addColorStop(0.7, "#0b262e");
    bg.addColorStop(1, "#07161c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Desktop icons on the left
    const icons = [
      { label: "MAZE", color: "#38e27c" },
      { label: "NOTES", color: "#f4f1e6" },
      { label: "CCTV", color: "#68b0ff" },
      { label: "CHAT", color: "#f5b942" }
    ];
    icons.forEach((ic, idx) => {
      const iy = 22 + idx * 78;
      ctx.fillStyle = ic.color;
      ctx.fillRect(24, iy, 34, 30);
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, iy, 34, 30);
      ctx.fillStyle = "#eef6fa";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(ic.label, 41, iy + 46);
    });

    // 3. Active window frame (if not minimized)
    if (activeApp) {
      const wx = 92;
      const wy = 14;
      const ww = 532;
      const wh = 380;

      // Beveled window shell
      ctx.fillStyle = "#c8c4bc";
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, ww, wh);

      // Classic blue titlebar
      const barGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
      barGrad.addColorStop(0, "#0b2563");
      barGrad.addColorStop(1, "#2b649e");
      ctx.fillStyle = barGrad;
      ctx.fillRect(wx + 3, wy + 3, ww - 6, 24);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "left";
      const titles = {
        maze: "MAZE_ESCAPE.EXE",
        notes: "NOTES.TXT - Notepad",
        cam: "HALLWAY_CAM.EXE - LIVE",
        chat: "NIGHT_CHAT.EXE"
      };
      ctx.fillText(titles[activeApp] || "WINDOW", wx + 10, wy + 19);

      // Close/min button
      ctx.fillStyle = "#c8c4bc";
      ctx.fillRect(wx + ww - 24, wy + 6, 18, 18);
      ctx.fillStyle = "#111";
      ctx.textAlign = "center";
      ctx.fillText("X", wx + ww - 15, wy + 19);

      // Window body
      const bx = wx + 4;
      const by = wy + 30;
      const bw = ww - 8;
      const bh = wh - 34;

      if (activeApp === "maze" && mazeCanvas) {
        ctx.drawImage(mazeCanvas, bx, by, bw, bh);
      } else if (activeApp === "cam" && camCanvas) {
        ctx.drawImage(camCanvas, bx, by, bw, bh);
      } else if (activeApp === "notes") {
        ctx.fillStyle = pcCorrupted ? "#140608" : "#f4f1e6";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = pcCorrupted ? "#ff3846" : "#222";
        ctx.font = "bold 16px monospace";
        ctx.textAlign = "left";
        const lines = pcCorrupted
          ? ["WAKE UP WAKE UP", "YOU NEVER LEFT BED.", "CHECK HALLWAY CCTV.", "IT IS BEHIND YOU."]
          : ["REALITY CHECK MEMO", "------------------", "- Check wall clock", "- Check window & mirror"];
        lines.forEach((ln, i) => ctx.fillText(ln, bx + 18, by + 38 + i * 32));
      } else if (activeApp === "chat") {
        ctx.fillStyle = "#11141a";
        ctx.fillRect(bx, by, bw, bh);
        const lines = pcCorrupted
          ? ["[UNKNOWN]: Don't open the door.", "[YOU]: Look at CCTV.", "[UNKNOWN]: Eyes closed..."]
          : ["[Delivery]: Left at front door.", "[Friend]: Still awake at 2AM?", "[System]: Online."];
        lines.forEach((ln, i) => {
          ctx.fillStyle = pcCorrupted ? "rgba(180,12,24,0.35)" : "rgba(255,255,255,0.08)";
          ctx.fillRect(bx + 14, by + 20 + i * 52, bw - 28, 38);
          ctx.fillStyle = pcCorrupted ? "#ff6b78" : "#dce2ee";
          ctx.font = "15px monospace";
          ctx.textAlign = "left";
          ctx.fillText(ln, bx + 24, by + 44 + i * 52);
        });
      }
    }

    // 4. Bottom Windows Taskbar
    ctx.fillStyle = "#c0bcb4";
    ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, h - 34, w, 2);

    // Start button
    ctx.fillStyle = "#d4d0c8";
    ctx.fillRect(6, h - 29, 64, 24);
    ctx.strokeStyle = "#404040";
    ctx.strokeRect(6, h - 29, 64, 24);
    ctx.fillStyle = "#111";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("Start", 38, h - 13);

    // Taskbar tabs
    const tabs = ["maze", "notes", "cam", "chat"];
    tabs.forEach((t, i) => {
      const tx = 78 + i * 96;
      const isAct = activeApp === t;
      ctx.fillStyle = isAct ? "#e6e2d8" : "#b8b4ac";
      ctx.fillRect(tx, h - 28, 90, 22);
      ctx.strokeStyle = isAct ? "#222" : "#666";
      ctx.strokeRect(tx, h - 28, 90, 22);
      ctx.fillStyle = "#111";
      ctx.font = "11px monospace";
      ctx.fillText(t.toUpperCase(), tx + 45, h - 13);
    });

    // System tray clock
    ctx.fillStyle = pcCorrupted ? "#2b0609" : "#b0aca4";
    ctx.fillRect(w - 94, h - 28, 86, 22);
    ctx.fillStyle = pcCorrupted ? "#ff3846" : "#111";
    ctx.font = "bold 12px monospace";
    ctx.fillText(clockText, w - 51, h - 13);

    this.monitorTex.needsUpdate = true;
  }

  update(dt, inChase = false, onFlickerBuzz = null, playerPos = null) {
    // Smooth door rotation
    this.doorAngle += (this.doorTargetAngle - this.doorAngle) * Math.min(1, dt * 8);
    this.doorPivot.rotation.y = this.doorAngle;

    // Smooth wardrobe double-door rotation
    if (this.wardrobeLeftPivot && this.wardrobeRightPivot) {
      this.wardrobeAngle += (this.wardrobeTargetAngle - this.wardrobeAngle) * Math.min(1, dt * 7);
      this.wardrobeLeftPivot.rotation.y = -this.wardrobeAngle;
      this.wardrobeRightPivot.rotation.y = this.wardrobeAngle;
    }

    // Ceiling fan rotation (lazy normal vs. violent backwards frenzy)
    if (this.ceilingFan) {
      const fanSpeed = this.anomalies.fan === "frenzy" ? -18.0 : 1.4;
      this.fanAngle += dt * fanSpeed;
      this.ceilingFan.rotation.y = this.fanAngle;
    }

    // Doll head smoothly rotates to stare straight at the player in a Dream!
    if (this.dollHead && this.anomalies.doll === "staring" && playerPos) {
      const dx = playerPos.x - this.dollGroup.position.x;
      const dz = playerPos.z - this.dollGroup.position.z;
      const targetYaw = Math.atan2(dx, dz) + Math.PI;
      this.dollHead.rotation.y += (targetYaw - this.dollHead.rotation.y) * Math.min(1, dt * 3.5);
    }

    // Live TV static animation when anomalous
    if (this.anomalies.tv === "static_face") {
      this._renderTV();
    }

    // Live monitor canvas update
    this.monitorTex.needsUpdate = true;

    // Clock ticking continuously (1 real sec = 3 in-game secs so minutes visibly flow)
    if (this.anomalies.clock === "normal") {
      this.clockTimeSec += dt * 3;
    } else if (this.anomalies.clock === "backwards") {
      this.clockTimeSec = Math.max(0, this.clockTimeSec - dt * 5);
    }
    this._renderClocks();

    // Bookshelf subtle trembling in dream
    if (this.booksGroup && this.anomalies.shelf === "upside_down") {
      this.booksGroup.position.x = -3.88 + Math.sin(performance.now() * 0.03) * 0.015;
    }

    // Floating storage boxes & shaking washing machine animations
    if (this.storageBoxesGroup && this.anomalies.storage === "floating_boxes") {
      this.storageBoxesGroup.position.y = 0.95 + Math.sin(performance.now() * 0.004) * 0.22;
    }
    if (this.washerGroup && this.anomalies.washer === "blood_spin") {
      this.washerGroup.position.x = 3.5 + (Math.random() - 0.5) * 0.04;
    }

    // Dramatic hallway fluorescent flickering across all 5 ceiling fixtures (disabled in Baby Mode!)
    if (this.babyMode) {
      this.hallwayLights.forEach((pl, i) => {
        pl.color.setHex(0xfff6e8);
        pl.intensity = 1.35;
        this.tubeMats[i].color.setHex(0xfffdf5);
      });
      return;
    }

    this.hallwayLights.forEach((pl, i) => {
      this.flickerTimers[i] -= dt;
      if (this.flickerTimers[i] > 0) return;

      if (inChase) {
        this.flickerTimers[i] = 0.045 + Math.random() * 0.11;
        const on = Math.random() < 0.45;
        const crimson = Math.random() < 0.65;
        pl.color.setHex(crimson ? 0xd91424 : 0xdceeff);
        pl.intensity = on ? 1.35 : 0.03;
        this.tubeMats[i].color.setHex(on ? (crimson ? 0xff2b3c : 0xeef6ff) : 0x15171c);
      } else {
        const roll = Math.random();
        if (roll < 0.35) {
          this.flickerTimers[i] = 0.06 + Math.random() * 0.14;
          pl.intensity = 0.04;
          this.tubeMats[i].color.setHex(0x181a20);
          if (i === 0 && onFlickerBuzz) onFlickerBuzz(0.4);
        } else if (roll < 0.62) {
          this.flickerTimers[i] = 0.05 + Math.random() * 0.1;
          pl.intensity = 0.38;
          this.tubeMats[i].color.setHex(0x6d7d8f);
        } else if (roll < 0.78) {
          this.flickerTimers[i] = 0.35 + Math.random() * 0.55;
          pl.intensity = 0.02;
          this.tubeMats[i].color.setHex(0x111318);
        } else {
          this.flickerTimers[i] = 0.18 + Math.random() * 0.65;
          pl.color.setHex(0xb8c8d8);
          pl.intensity = 0.98;
          this.tubeMats[i].color.setHex(0xdceeff);
        }
      }
    });
  }
}

