import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SANCTUARY_STRUCTURES } from '../data/homelabData';
import type { EnvironmentSettings, StructureId } from '../types/kaminari';
import { computeLightingState, groundHeightAt } from '../utils/environmentTime';

// Reusable module-scope scratch objects to guarantee zero GC allocations per frame
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

export interface SanctuaryHoverInfo {
  structureId: StructureId;
  screenX: number;
  screenY: number;
}

export interface SanctuarySceneCallbacks {
  onHoverStructure: (info: SanctuaryHoverInfo | null) => void;
  onSelectStructure: (structureId: StructureId) => void;
  onWebglUnavailable?: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4e3829';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 64; i++) {
    const y = i * 4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 20, 14, 0.25)' : 'rgba(110, 82, 58, 0.14)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 40; i++) {
    const x = (i * 37) % 256;
    ctx.fillStyle = 'rgba(20, 12, 8, 0.22)';
    ctx.fillRect(x, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createProceduralStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c605e';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 28;
    for (let c = -1; c < 5; c++) {
      const x = c * 64 + offset;
      const y = r * rowH;
      const shade = 78 + ((r * 17 + c * 29) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 2})`;
      ctx.fillRect(x + 2, y + 2, 60, rowH - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createShojiTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f5e8c8';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#2d241e';
  for (let i = 0; i <= 4; i++) {
    const pos = i * 64;
    ctx.fillRect(pos - 3, 0, 6, 256);
    ctx.fillRect(0, pos - 3, 256, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SanctuaryScene {
  private container: HTMLElement;
  private callbacks: SanctuarySceneCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private isSoftwareGl = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.ShaderMaterial;
  private sunOrb!: THREE.Mesh;
  private sunOrbMat!: THREE.MeshBasicMaterial;
  private starPoints!: THREE.Points;
  private starMat!: THREE.PointsMaterial;
  private waterMesh!: THREE.Mesh;
  private waterMat!: THREE.MeshStandardMaterial;
  private waterfallMat!: THREE.MeshStandardMaterial;

  private lanternCoreMats: THREE.MeshStandardMaterial[] = [];
  private lanternLights: THREE.PointLight[] = [];
  private windowMat!: THREE.MeshStandardMaterial;
  private conduitMat!: THREE.MeshStandardMaterial;
  private serverCoreMat!: THREE.MeshStandardMaterial;

  private sensorRing!: THREE.Group;
  private cloudsGroup = new THREE.Group();
  private cloudMat!: THREE.MeshStandardMaterial;
  private sakuraPoints!: THREE.Points;
  private sakuraMat!: THREE.PointsMaterial;
  private fireflyPoints!: THREE.Points;
  private fireflyMat!: THREE.PointsMaterial;

  private proxyMeshes: THREE.Mesh[] = [];
  private structureGroups = new Map<StructureId, THREE.Group>();
  private hoveredId: StructureId | null = null;

  private currentSettings: EnvironmentSettings;
  private currentHour = 12.5;
  private targetCameraPos = new THREE.Vector3(0, 14.5, 43);
  private targetLookAt = new THREE.Vector3(0, 4.2, -5);
  private cameraAnimating = false;
  private pointerNdc = { x: 0, y: 0 };
  private lastRaycastMs = 0;

  private frameId = 0;
  private disposed = false;
  private startTime = performance.now();
  private lastTickTime = performance.now();
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    initialSettings: EnvironmentSettings,
    initialHour: number,
    callbacks: SanctuarySceneCallbacks
  ) {
    this.container = container;
    this.currentSettings = initialSettings;
    this.currentHour = initialHour;
    this.callbacks = callbacks;
    this.init();
  }

  private init(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        alpha: false,
        preserveDrawingBuffer: this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebglUnavailable?.();
      return;
    }

    this.renderer = renderer;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc6dade, 0.006);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 260);
    this.camera.position.copy(this.targetCameraPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.targetLookAt);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 58;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.65;
    this.controls.addEventListener('start', () => {
      this.cameraAnimating = false;
    });

    this.buildLighting();
    this.buildSkyAndAtmosphere();
    this.buildTerrainAndWater();
    this.buildDistantMountains();
    this.buildFoliage();
    this.buildStructures();
    this.buildLanternsAndPathways();
    this.buildParticles();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyEnvironmentState(this.currentSettings, this.currentHour);
    this.bindEvents();
    this.startLoop();
  }

  private buildLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xc0e0f6, 0x5c6e4e, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e2, 2.2);
    this.sunLight.position.set(18, 32, -18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
  }

  private buildSkyAndAtmosphere(): void {
    const skyGeo = new THREE.SphereGeometry(140, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#5294d6') },
        uHorizonColor: { value: new THREE.Color('#d2e4f0') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(skyMesh);
    this.disposables.push(skyGeo, this.skyMat);

    // Sun / Moon Disc
    const orbGeo = new THREE.SphereGeometry(2.6, 20, 16);
    this.sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4, fog: false });
    this.sunOrb = new THREE.Mesh(orbGeo, this.sunOrbMat);
    this.scene.add(this.sunOrb);
    this.disposables.push(orbGeo, this.sunOrbMat);

    // Stars
    const starCount = 340;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.42);
      const r = 115;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xf4f2e8,
      size: 0.75,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.starPoints);
    this.disposables.push(starGeo, this.starMat);

    // Stylized drifting cloud clusters
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8f6f0,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
    });
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);
    this.disposables.push(this.cloudMat, puffGeo);

    for (let i = 0; i < 8; i++) {
      const cluster = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(puffGeo, this.cloudMat);
        puff.position.set((p - 1.5) * 2.4, (p % 2) * 0.65, ((p * 7) % 3) * 0.7);
        puff.scale.set(2.8 - Math.abs(p - 1.5) * 0.4, 1.15, 2.0);
        cluster.add(puff);
      }
      cluster.position.set(-48 + i * 15, 24 + (i % 3) * 3.5, -36 - (i % 4) * 9);
      cluster.userData.speed = 0.45 + (i % 3) * 0.18;
      this.cloudsGroup.add(cluster);
    }
    this.scene.add(this.cloudsGroup);
  }

  private buildTerrainAndWater(): void {
    const size = 140;
    const segs = 76;
    const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = groundHeightAt(x, z);
      pos.setY(i, y);

      const riverCenterZ = 11 + Math.sin(x * 0.1) * 2.2;
      const riverDist = Math.abs(z - riverCenterZ);
      const isPath =
        (Math.abs(x) < 2.1 && z > -2 && z < 18) ||
        (Math.abs(z + 2) < 1.6 && Math.abs(x) < 13);

      if (riverDist < 2.7) {
        _colorA.setHex(0x4f5a52);
      } else if (isPath) {
        _colorA.setHex(0x7d7a72);
      } else if (y > 4.2) {
        _colorA.setHex(0x2c4434);
      } else {
        _colorA.setHex(0x466343);
        const tint = (Math.sin(x * 0.25) + Math.cos(z * 0.25)) * 0.03;
        _colorA.offsetHSL(0, 0, tint);
      }

      colors[i * 3] = _colorA.r;
      colors[i * 3 + 1] = _colorA.g;
      colors[i * 3 + 2] = _colorA.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.03,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);
    this.disposables.push(terrainGeo, terrainMat);

    // River water plane
    const waterGeo = new THREE.PlaneGeometry(110, 9.5, 48, 8);
    waterGeo.rotateX(-Math.PI / 2);
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      wPos.setZ(i, wz + Math.sin(wx * 0.1) * 2.2);
    }
    waterGeo.computeVertexNormals();

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x3b6f78,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.88,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, this.waterMat);
    this.waterMesh.position.set(0, -0.35, 11);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);
    this.disposables.push(waterGeo, this.waterMat);

    // Waterfall cascade on rear-left ridge
    const wfGeo = new THREE.BoxGeometry(3.2, 11.5, 0.8);
    this.waterfallMat = new THREE.MeshStandardMaterial({
      color: 0xcfe8ee,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0x4b7e8c,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.82,
    });
    const waterfall = new THREE.Mesh(wfGeo, this.waterfallMat);
    waterfall.position.set(-25, 4.5, -14);
    waterfall.rotation.y = 0.45;
    waterfall.rotation.x = 0.16;
    this.scene.add(waterfall);
    this.disposables.push(wfGeo, this.waterfallMat);
  }

  private buildDistantMountains(): void {
    const mtMat = new THREE.MeshStandardMaterial({
      color: 0x2f433d,
      roughness: 0.95,
      metalness: 0.0,
    });
    const mtGeo = new THREE.ConeGeometry(1, 1, 7);
    this.disposables.push(mtMat, mtGeo);

    const peaks = [
      { x: -46, z: -48, r: 24, h: 28 },
      { x: -16, z: -56, r: 28, h: 35 },
      { x: 18, z: -54, r: 26, h: 32 },
      { x: 48, z: -44, r: 22, h: 25 },
      { x: -58, z: -18, r: 20, h: 22 },
      { x: 58, z: -14, r: 22, h: 24 },
    ];

    for (const p of peaks) {
      const m = new THREE.Mesh(mtGeo, mtMat);
      m.scale.set(p.r, p.h, p.r * 0.85);
      m.position.set(p.x, p.h * 0.42, p.z);
      m.rotation.y = p.x * 0.1;
      this.scene.add(m);
    }
  }

  private buildFoliage(): void {
    // 1. Instanced Bamboo Stalks
    const bambooCount = 96;
    const stalkGeo = new THREE.CylinderGeometry(0.09, 0.13, 6.4, 6);
    stalkGeo.translate(0, 3.2, 0);
    const stalkMat = new THREE.MeshStandardMaterial({
      color: 0x5c844a,
      roughness: 0.65,
      metalness: 0.05,
    });
    const bambooMesh = new THREE.InstancedMesh(stalkGeo, stalkMat, bambooCount);
    bambooMesh.castShadow = true;

    const dummy = new THREE.Object3D();
    const tintColor = new THREE.Color();
    let idx = 0;
    for (let i = 0; i < bambooCount; i++) {
      const clusterSide = i % 2 === 0 ? -1 : 1;
      const bx = clusterSide * (16 + ((i * 19) % 16)) + Math.sin(i * 1.7) * 2.5;
      const bz = -14 + ((i * 23) % 28);
      const by = groundHeightAt(bx, bz);
      const s = 0.78 + ((i * 13) % 10) * 0.045;
      dummy.position.set(bx, by, bz);
      dummy.scale.set(s, s * (0.9 + (i % 4) * 0.12), s);
      dummy.rotation.set(Math.sin(i) * 0.06, i * 0.7, Math.cos(i) * 0.06);
      dummy.updateMatrix();
      bambooMesh.setMatrixAt(idx, dummy.matrix);
      tintColor.setHex(0x557e46).offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      bambooMesh.setColorAt(idx, tintColor);
      idx++;
    }
    bambooMesh.instanceMatrix.needsUpdate = true;
    if (bambooMesh.instanceColor) bambooMesh.instanceColor.needsUpdate = true;
    bambooMesh.computeBoundingSphere();
    this.scene.add(bambooMesh);
    this.disposables.push(stalkGeo, stalkMat);

    // 2. Instanced Pine/Cedar Trees (Trunks + Foliage)
    const pineCount = 42;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.4, 6);
    trunkGeo.translate(0, 1.2, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x483428, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(1.85, 4.4, 7);
    crownGeo.translate(0, 3.8, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d4e38, roughness: 0.85 });

    const pineTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCount);
    const pineCrowns = new THREE.InstancedMesh(crownGeo, crownMat, pineCount);
    pineCrowns.castShadow = true;

    for (let i = 0; i < pineCount; i++) {
      const angle = (i / pineCount) * Math.PI * 2;
      const radius = 24 + (i % 4) * 5.2;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius - 4;
      const py = groundHeightAt(px, pz);
      const scale = 0.85 + (i % 5) * 0.14;
      dummy.position.set(px, py, pz);
      dummy.scale.set(scale, scale, scale);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      pineTrunks.setMatrixAt(i, dummy.matrix);
      pineCrowns.setMatrixAt(i, dummy.matrix);
      tintColor.setHex(0x2d4e38).offsetHSL(0, 0, ((i % 4) - 1.5) * 0.025);
      pineCrowns.setColorAt(i, tintColor);
    }
    pineTrunks.instanceMatrix.needsUpdate = true;
    pineCrowns.instanceMatrix.needsUpdate = true;
    if (pineCrowns.instanceColor) pineCrowns.instanceColor.needsUpdate = true;
    pineTrunks.computeBoundingSphere();
    pineCrowns.computeBoundingSphere();
    this.scene.add(pineTrunks, pineCrowns);
    this.disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

    // 3. Cherry Blossom (Sakura) Trees around gardens
    const sakuraSpots: Array<[number, number]> = [
      [-6.5, 4.2],
      [6.8, 4.5],
      [-15.5, 3.5],
      [15.8, -1.5],
      [-5.5, -13.5],
      [6.5, -13.2],
      [-7.2, 16.2],
      [7.8, 16.0],
    ];
    const sakuraCanopyGeo = new THREE.DodecahedronGeometry(1.9, 1);
    const sakuraCanopyMat = new THREE.MeshStandardMaterial({
      color: 0xe6b4bf,
      roughness: 0.78,
      metalness: 0.0,
    });
    this.disposables.push(sakuraCanopyGeo, sakuraCanopyMat);

    for (const [sx, sz] of sakuraSpots) {
      const sy = groundHeightAt(sx, sz);
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.scale.set(0.85, 1.15, 0.85);
      const c1 = new THREE.Mesh(sakuraCanopyGeo, sakuraCanopyMat);
      c1.position.set(0, 3.1, 0);
      c1.scale.set(1.15, 0.72, 1.05);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(sakuraCanopyGeo, sakuraCanopyMat);
      c2.position.set(0.9, 2.7, 0.5);
      c2.scale.set(0.75, 0.55, 0.75);
      c2.castShadow = true;
      tree.add(trunk, c1, c2);
      tree.position.set(sx, sy, sz);
      this.scene.add(tree);
    }
  }

  private buildStructures(): void {
    const woodTex = createProceduralWoodTexture();
    const stoneTex = createProceduralStoneTexture();
    const shojiTex = createShojiTexture();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    woodTex.anisotropy = maxAniso;
    stoneTex.anisotropy = maxAniso;
    shojiTex.anisotropy = maxAniso;
    this.disposables.push(woodTex, stoneTex, shojiTex);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const darkTimberMat = new THREE.MeshStandardMaterial({
      color: 0x3b2b22,
      map: woodTex,
      roughness: 0.74,
      metalness: 0.06,
    });
    const warmTimberMat = new THREE.MeshStandardMaterial({
      color: 0x9b744f,
      map: woodTex,
      roughness: 0.68,
      metalness: 0.05,
    });
    const roofTileMat = new THREE.MeshStandardMaterial({
      color: 0x2a323b,
      roughness: 0.52,
      metalness: 0.22,
    });
    const plasterMat = new THREE.MeshStandardMaterial({
      color: 0xebe4d4,
      roughness: 0.84,
      metalness: 0.02,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xb63928,
      roughness: 0.44,
      metalness: 0.14,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc99c48,
      roughness: 0.25,
      metalness: 0.86,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1c2e36,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.54 : 0.58,
    });
    this.windowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: shojiTex,
      emissive: 0xffb85c,
      emissiveIntensity: 0.25,
      roughness: 0.65,
    });
    this.serverCoreMat = new THREE.MeshStandardMaterial({
      color: 0x62b898,
      emissive: 0x4ca888,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.3,
    });
    this.conduitMat = new THREE.MeshStandardMaterial({
      color: 0xd4aa5a,
      emissive: 0xc8953a,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.5,
    });

    this.disposables.push(
      stoneMat,
      darkTimberMat,
      warmTimberMat,
      roofTileMat,
      plasterMat,
      vermilionMat,
      goldMat,
      glassMat,
      this.windowMat,
      this.serverCoreMat,
      this.conduitMat
    );

    const addPagodaRoof = (parent: THREE.Group, width: number, depth: number, y: number, height: number) => {
      const roofGeo = new THREE.ConeGeometry(Math.max(width, depth) * 0.74, height, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofTileMat);
      roof.position.y = y + height / 2;
      roof.scale.set(width / Math.max(width, depth), 1, depth / Math.max(width, depth));
      roof.castShadow = true;
      roof.receiveShadow = true;
      parent.add(roof);
      this.disposables.push(roofGeo);
    };

    const registerStructure = (
      id: StructureId,
      group: THREE.Group,
      proxySize: [number, number, number],
      proxyCenterY: number
    ) => {
      const struct = SANCTUARY_STRUCTURES.find((s) => s.id === id)!;
      const [px, , pz] = struct.position;
      const gy = groundHeightAt(px, pz);
      group.position.set(px, gy, pz);
      this.scene.add(group);
      this.structureGroups.set(id, group);

      // Raycast proxy mesh on layer 1
      const proxyGeo = new THREE.BoxGeometry(proxySize[0], proxySize[1], proxySize[2]);
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.set(px, gy + proxyCenterY, pz);
      proxy.layers.set(1);
      proxy.userData.structureId = id;
      this.scene.add(proxy);
      this.proxyMeshes.push(proxy);
      this.disposables.push(proxyGeo, proxyMat);
    };

    // 1. CENTRAL FORTRESS (Kaminari Keep - Proxmox Core)
    {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 2.2, 4), stoneMat);
      base.rotation.y = Math.PI / 4;
      base.position.y = 1.1;
      base.castShadow = true;
      base.receiveShadow = true;

      const hall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 5.8), plasterMat);
      hall.position.y = 3.6;
      hall.castShadow = true;

      // Glass atrium exposing glowing server monoliths
      const glassBay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 6.0), glassMat);
      glassBay.position.y = 3.6;

      for (let i = -1; i <= 1; i++) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 1.1), darkTimberMat);
        rack.position.set(i * 0.95, 3.45, 0);
        const coreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 1.14), this.serverCoreMat);
        coreStrip.position.set(i * 0.95, 3.45, 0);
        g.add(rack, coreStrip);
      }

      // Corner dark timber pillars
      for (const sx of [-3.35, 3.35]) {
        for (const sz of [-2.85, 2.85]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), darkTimberMat);
          col.position.set(sx, 3.6, sz);
          g.add(col);
        }
      }

      addPagodaRoof(g, 9.2, 8.2, 5.1, 1.8);

      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 4.2), this.windowMat);
      tier2.position.y = 6.9;
      tier2.castShadow = true;
      addPagodaRoof(g, 6.8, 6.2, 7.9, 1.6);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 8), goldMat);
      spire.position.y = 9.9;
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
      crest.position.y = 10.6;

      g.add(base, hall, glassBay, tier2, spire, crest);
      registerStructure('fortress', g, [9.5, 11, 8.5], 5.5);
    }

    // 2. SERVER PAVILIONS (VM / LXC Wings)
    {
      const g = new THREE.Group();
      for (const ox of [-2.3, 2.3]) {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 4.2), stoneMat);
        plinth.position.set(ox, 0.35, 0);
        const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.2, 3.6), this.windowMat);
        body.position.set(ox, 1.8, 0);
        body.castShadow = true;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.25, 3.8), darkTimberMat);
        frame.position.set(ox, 2.9, 0);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.35, 4), roofTileMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(ox, 3.6, 0);
        roof.castShadow = true;
        g.add(plinth, body, frame, roof);
      }
      // Elevated cedar walkway linking the wings
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 1.2), warmTimberMat);
      bridge.position.y = 1.4;
      g.add(bridge);
      registerStructure('servers', g, [8.6, 5.0, 4.8], 2.5);
    }

    // 3. OBSERVATION TOWER (Kanshi Watchtower - Analytics)
    {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.6, 1.4, 6), stoneMat);
      base.position.y = 0.7;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 2.2), darkTimberMat);
      shaft.position.y = 4.1;
      shaft.castShadow = true;
      const lanternRoom = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 2.8), this.windowMat);
      lanternRoom.position.y = 7.4;
      addPagodaRoof(g, 4.6, 4.6, 8.1, 1.5);

      this.sensorRing = new THREE.Group();
      this.sensorRing.position.y = 10.1;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), goldMat);
      ring.rotation.x = Math.PI / 2;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.5, 8), goldMat);
      this.sensorRing.add(ring, mast);

      g.add(base, shaft, lanternRoom, this.sensorRing);
      registerStructure('tower', g, [4.8, 11.2, 4.8], 5.6);
    }

    // 4. NETWORK GATEWAY (Vermilion Torii & Arched Bridge)
    {
      const g = new THREE.Group();
      // Arched bridge over river
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 6.8), warmTimberMat);
      deck.position.y = 0.95;
      deck.castShadow = true;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 6.8), vermilionMat);
      railL.position.set(-1.8, 1.45, 0);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 6.8), vermilionMat);
      railR.position.set(1.8, 1.45, 0);

      // Vermilion Torii Gate
      for (const px of [-1.75, 1.75]) {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), stoneMat);
        plinth.position.set(px, 1.25, 0);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.4, 12), vermilionMat);
        pillar.position.set(px, 3.6, 0);
        pillar.castShadow = true;
        g.add(plinth, pillar);
      }
      const nuki = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.26, 0.24), vermilionMat);
      nuki.position.y = 4.9;
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.34, 0.48), vermilionMat);
      kasagi.position.y = 5.78;
      const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.16, 0.54), darkTimberMat);
      kasagiCap.position.y = 6.0;

      g.add(deck, railL, railR, nuki, kasagi, kasagiCap);
      registerStructure('gateway', g, [6.2, 6.6, 7.2], 3.3);
    }

    // 5. UNDERGROUND CHAMBER (Chika Shell Chamber - Terminal)
    {
      const g = new THREE.Group();
      const surround = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 4.2), stoneMat);
      surround.position.y = 1.1;
      surround.castShadow = true;
      const portal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 4.35), this.windowMat);
      portal.position.y = 0.95;
      const lintelRoof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.38, 4.8), roofTileMat);
      lintelRoof.position.y = 2.35;
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.1, 8), goldMat);
      vent.position.set(1.4, 2.9, -0.8);
      g.add(surround, portal, lintelRoof, vent);
      registerStructure('chamber', g, [5.4, 3.8, 4.8], 1.8);
    }

    // 6. ARCHIVE BUILDING (Kura Storehouse - Storage & Backups)
    {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 4.4), stoneMat);
      base.position.y = 0.4;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 4.0), plasterMat);
      walls.position.y = 2.3;
      walls.castShadow = true;
      const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.25, 18), goldMat);
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.position.set(0, 2.1, 2.02);
      addPagodaRoof(g, 6.2, 5.4, 3.8, 1.6);
      g.add(base, walls, vaultDoor);
      registerStructure('archive', g, [6.2, 5.6, 5.4], 2.8);
    }

    // 7. SERVICE DISTRICT (Machiya Service Row - 28 Services)
    {
      const g = new THREE.Group();
      const offsets: Array<[number, number, number]> = [
        [-2.4, 0, -0.8],
        [0.2, 0.2, 0.4],
        [2.7, -0.1, -0.4],
      ];
      for (const [mx, my, mz] of offsets) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.4), warmTimberMat);
        body.position.set(mx, my + 1.0, mz);
        body.castShadow = true;
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 2.46), this.windowMat);
        win.position.set(mx, my + 1.0, mz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.05, 4), roofTileMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(mx, my + 2.5, mz);
        g.add(body, win, roof);
      }
      registerStructure('district', g, [7.8, 3.8, 4.2], 1.9);
    }

    // 8. AUTOMATION SHRINE (Inari Shrine)
    {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 4.2), stoneMat);
      base.position.y = 0.45;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 2.8), vermilionMat);
      hall.position.y = 1.9;
      hall.castShadow = true;
      const shoji = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 2.86), this.windowMat);
      shoji.position.y = 1.85;
      addPagodaRoof(g, 4.6, 4.6, 2.9, 1.45);
      const energyRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 8, 28), this.conduitMat);
      energyRing.rotation.x = Math.PI / 2;
      energyRing.position.y = 4.65;
      g.add(base, hall, shoji, energyRing);
      registerStructure('shrine', g, [5.0, 5.2, 5.0], 2.5);
    }
  }

  private buildLanternsAndPathways(): void {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7370, roughness: 0.85 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.65 });
    this.disposables.push(stoneMat, capMat);

    const lanternSpots: Array<[number, number]> = [
      [-2.3, 4.8],
      [2.3, 4.8],
      [-2.3, 15.8],
      [2.3, 15.8],
      [-7.2, -1.8],
      [7.2, -1.8],
      [17.5, -10.5],
      [-15.5, -8.5],
    ];

    lanternSpots.forEach(([lx, lz], i) => {
      const ly = groundHeightAt(lx, lz);
      const toro = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 6), stoneMat);
      post.position.y = 0.6;
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffe4aa,
        emissive: 0xffa83e,
        emissiveIntensity: 0.3,
        roughness: 0.3,
      });
      this.lanternCoreMats.push(coreMat);
      this.disposables.push(coreMat);

      const core = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), coreMat);
      core.position.y = 1.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.38, 6), capMat);
      roof.position.y = 1.78;
      toro.add(post, core, roof);
      toro.position.set(lx, ly, lz);
      this.scene.add(toro);

      // Budget max 2 unshadowed PointLights for crisp lantern glow without fragment shader bloat
      if (i < 2) {
        const light = new THREE.PointLight(0xffaa4c, 0.75, 22, 1.45);
        light.position.set(lx, ly + 1.5, lz);
        this.scene.add(light);
        this.lanternLights.push(light);
      }
    });

    // Glowing underground fiber conduit strips connecting gateway -> fortress -> wings
    const conduitPaths: Array<[number, number, number, number]> = [
      [0, 6.2, 0.18, 8.5],
      [-6.0, -3.0, 9.0, 0.18],
      [6.0, -3.8, 8.5, 0.18],
    ];
    for (const [cx, cz, w, d] of conduitPaths) {
      const cy = groundHeightAt(cx, cz) + 0.04;
      const stripGeo = new THREE.BoxGeometry(w, 0.06, d);
      const strip = new THREE.Mesh(stripGeo, this.conduitMat);
      strip.position.set(cx, cy, cz);
      this.scene.add(strip);
      this.disposables.push(stripGeo);
    }
  }

  private buildParticles(): void {
    // Sakura petals
    const petalCount = 120;
    const petalPos = new Float32Array(petalCount * 3);
    for (let i = 0; i < petalCount; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 46;
      petalPos[i * 3 + 1] = 1.5 + Math.random() * 14;
      petalPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
    this.sakuraMat = new THREE.PointsMaterial({
      color: 0xf4c2cf,
      size: 0.24,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.sakuraPoints = new THREE.Points(petalGeo, this.sakuraMat);
    this.scene.add(this.sakuraPoints);
    this.disposables.push(petalGeo, this.sakuraMat);

    // Fireflies
    const fireflyCount = 85;
    const flyPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      flyPos[i * 3] = (Math.random() - 0.5) * 44;
      flyPos[i * 3 + 1] = 0.8 + Math.random() * 6.5;
      flyPos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    const flyGeo = new THREE.BufferGeometry();
    flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
    this.fireflyMat = new THREE.PointsMaterial({
      color: 0xf7d26a,
      size: 0.26,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.fireflyPoints = new THREE.Points(flyGeo, this.fireflyMat);
    this.scene.add(this.fireflyPoints);
    this.disposables.push(flyGeo, this.fireflyMat);
  }

  public applyEnvironmentState(settings: EnvironmentSettings, hour: number): void {
    this.currentSettings = settings;
    this.currentHour = hour;
    if (!this.scene) return;

    const lit = computeLightingState(hour);
    const intensityScale = settings.environmentIntensity;

    this.skyMat.uniforms.uTopColor.value.set(lit.skyTopHex);
    this.skyMat.uniforms.uHorizonColor.value.set(lit.skyHorizonHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(lit.fogHex);
      this.scene.fog.density = lit.fogDensity;
    }

    this.sunLight.color.set(lit.sunColorHex);
    this.sunLight.intensity = lit.sunIntensity * intensityScale;
    this.sunLight.position.set(...lit.sunPosition);

    this.hemiLight.color.set(lit.hemiSkyHex);
    this.hemiLight.groundColor.set(lit.hemiGroundHex);
    this.hemiLight.intensity = lit.hemiIntensity * intensityScale;

    this.sunOrb.position.set(
      lit.sunPosition[0] * 1.9,
      lit.sunPosition[1] * 1.7,
      lit.sunPosition[2] * 1.9
    );
    this.sunOrbMat.color.set(lit.sunColorHex);

    this.starMat.opacity = lit.starOpacity;
    const dayFactor = Math.max(0, Math.min(1, 1 - lit.starOpacity));
    this.scene.environmentIntensity = (0.08 + dayFactor * 0.68) * intensityScale;
    this.renderer.toneMappingExposure = 0.92 + dayFactor * 0.16;

    if (this.cloudMat) {
      _colorA.setHex(0x283854);
      _colorB.set(lit.phase === 'sunset' ? 0xf0c2a4 : 0xf8f6f0);
      this.cloudMat.color.copy(_colorA).lerp(_colorB, dayFactor);
      this.cloudMat.opacity = 0.34 + dayFactor * 0.48;
    }

    this.windowMat.emissiveIntensity = lit.windowGlowIntensity * intensityScale;
    this.conduitMat.emissiveIntensity = lit.conduitGlowIntensity * intensityScale;
    this.serverCoreMat.emissiveIntensity = (0.85 + lit.conduitGlowIntensity * 0.65) * intensityScale;

    for (const mat of this.lanternCoreMats) {
      mat.emissiveIntensity = lit.lanternIntensity * intensityScale;
    }
    for (const pl of this.lanternLights) {
      pl.intensity = lit.lanternIntensity * 3.8 * intensityScale;
    }

    this.fireflyMat.opacity = lit.fireflyIntensity * 0.85;
    this.sakuraMat.opacity = lit.petalIntensity * 0.72;
  }

  public focusStructure(structureId: StructureId | null): void {
    if (!structureId) {
      this.targetCameraPos.set(0, 14.5, 43);
      this.targetLookAt.set(0, 4.2, -5);
      this.cameraAnimating = true;
      return;
    }
    const found = SANCTUARY_STRUCTURES.find((s) => s.id === structureId);
    if (!found) return;
    this.targetCameraPos.set(...found.cameraOffset);
    this.targetLookAt.set(...found.lookAtOffset);
    this.cameraAnimating = true;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const now = performance.now();
      if (now - this.lastRaycastMs < 45) return;
      this.lastRaycastMs = now;

      _mouse.set(this.pointerNdc.x, this.pointerNdc.y);
      _raycaster.setFromCamera(_mouse, this.camera);
      const hits = _raycaster.intersectObjects(this.proxyMeshes, false);

      if (hits.length > 0) {
        const hitId = hits[0].object.userData.structureId as StructureId;
        this.hoveredId = hitId;
        dom.style.cursor = 'pointer';
        this.callbacks.onHoverStructure({
          structureId: hitId,
          screenX: e.clientX,
          screenY: e.clientY,
        });
      } else if (this.hoveredId !== null) {
        this.hoveredId = null;
        dom.style.cursor = 'grab';
        this.callbacks.onHoverStructure(null);
      }
    };

    const onClick = (e: MouseEvent) => {
      const rect = dom.getBoundingClientRect();
      _mouse.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      _raycaster.setFromCamera(_mouse, this.camera);
      const hits = _raycaster.intersectObjects(this.proxyMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.structureId as StructureId;
        this.focusStructure(hitId);
        this.callbacks.onSelectStructure(hitId);
      }
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.render(this.scene, this.camera);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('click', onClick);
    window.addEventListener('resize', onResize);

    this.disposables.push({
      dispose: () => {
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('click', onClick);
        window.removeEventListener('resize', onResize);
      },
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        polls++;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && polls < 40) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 200);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 200);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTickTime) / 1000);
      const elapsed = (now - this.startTime) / 1000;
      this.lastTickTime = now;

      const motionFactor = this.currentSettings.reducedMotion
        ? 0
        : this.currentSettings.motionIntensity;

      // Smoothly damp camera toward focused structure
      if (this.cameraAnimating) {
        const dampLambda = this.currentSettings.reducedMotion ? 16 : 4.2;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCameraPos.x, dampLambda, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCameraPos.y, dampLambda, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCameraPos.z, dampLambda, dt);

        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetLookAt.x, dampLambda, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetLookAt.y, dampLambda, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetLookAt.z, dampLambda, dt);

        if (
          this.camera.position.distanceToSquared(this.targetCameraPos) < 0.04 &&
          this.controls.target.distanceToSquared(this.targetLookAt) < 0.04
        ) {
          this.cameraAnimating = false;
        }
      } else if (motionFactor > 0.01) {
        // Gentle mouse parallax offset on look target
        _vec3A.set(this.pointerNdc.x * 0.45 * motionFactor, this.pointerNdc.y * 0.25 * motionFactor, 0);
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.targetLookAt.x + _vec3A.x,
          2.2,
          dt
        );
      }

      // Hover elevation subtle visual cue
      this.structureGroups.forEach((grp, id) => {
        const targetScale = id === this.hoveredId ? 1.035 : 1.0;
        const s = THREE.MathUtils.damp(grp.scale.x, targetScale, 8, dt);
        grp.scale.set(s, s, s);
      });

      // Environmental living motion
      if (motionFactor > 0) {
        if (this.sensorRing) {
          this.sensorRing.rotation.y += dt * 0.55 * motionFactor;
        }
        for (const c of this.cloudsGroup.children) {
          c.position.x += (c.userData.speed || 0.5) * dt * motionFactor;
          if (c.position.x > 62) c.position.x = -62;
        }

        // Sakura falling drift
        const sAttr = this.sakuraPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < sAttr.count; i++) {
          let y = sAttr.getY(i) - dt * (0.65 + (i % 4) * 0.15) * motionFactor;
          let x = sAttr.getX(i) + Math.sin(elapsed + i) * dt * 0.45 * motionFactor;
          if (y < 0.2) {
            y = 14 + (i % 4);
            x = ((i * 17) % 44) - 22;
          }
          sAttr.setXY(i, x, y);
        }
        sAttr.needsUpdate = true;

        // Fireflies gentle float
        const fAttr = this.fireflyPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < fAttr.count; i++) {
          const fy = fAttr.getY(i) + Math.sin(elapsed * 1.4 + i) * dt * 0.25 * motionFactor;
          const fx = fAttr.getX(i) + Math.cos(elapsed * 0.9 + i * 0.7) * dt * 0.22 * motionFactor;
          fAttr.setXY(i, fx, fy);
        }
        fAttr.needsUpdate = true;

        // River & waterfall shimmer
        this.waterMat.opacity = 0.82 + Math.sin(elapsed * 1.6) * 0.04;
        this.waterfallMat.emissiveIntensity = 0.22 + Math.sin(elapsed * 3.0) * 0.08;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.controls?.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
