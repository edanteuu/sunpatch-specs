import { BED, DEMO, PLANTS, PlantDef, evaluateHours, sunHoursAt } from "./SunPatchCore";
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import { SunPatchSlice2 } from "./SunPatchSlice2";

const POT_PROFILE: [number, number][] = [
  [0, 0],
  [7, 0],
  [8.2, 2],
  [9, 12],
  [9.5, 14],
  [0, 14],
];
const POT_SEGMENTS = 20;

@component
export class SunPatchPlantPot extends BaseScriptComponent {
  @input displayName!: string;
  @input potVisualHost!: SceneObject;
  @input foliageHost!: SceneObject;
  @input pinchTarget!: SceneObject;
  @input cardHost!: SceneObject;
  @input cardTextHost!: SceneObject;
  @input potMaterial!: Material;
  @input leafMaterial!: Material;
  @input cardMaterial!: Material;
  @input inBandMaterial!: Material;
  @input outOfBandMaterial!: Material;
  @input chimeTrack!: AudioTrackAsset;
  @input slice2Controller!: SunPatchSlice2;

  private cardText!: Text;
  private plant!: PlantDef;
  private ringVisual!: RenderMeshVisual;
  private chime!: AudioComponent;
  private pointerText!: Text;
  private pointerCamera!: Camera;
  private hasBandState = false;
  private inBand = false;
  private currentHours = 0;
  private chimePlayCount = 0;
  private lastX = -10000;
  private lastZ = -10000;
  private lastLatitude = 1000;

  onAwake(): void {
    if (!this.displayName || !this.potVisualHost || !this.foliageHost || !this.pinchTarget ||
        !this.cardHost || !this.cardTextHost || !this.potMaterial || !this.leafMaterial ||
        !this.cardMaterial || !this.inBandMaterial || !this.outOfBandMaterial ||
        !this.chimeTrack || !this.slice2Controller) {
      print("SunPatchPlantPot: required scene or material inputs are missing.");
      return;
    }

    this.cardText = this.cardTextHost.getComponent("Component.Text") as Text;
    if (!this.cardText) {
      print(`SunPatchPlantPot: Text component missing on ${this.cardTextHost.name}.`);
      return;
    }
    this.cardText.size = 116;
    this.cardText.weight = 700;
    this.cardText.textFill.color = new vec4(1, 0.96, 0.82, 1);
    this.cardText.horizontalAlignment = 1;
    this.cardText.verticalAlignment = 1;
    this.plant = PLANTS.find((item) => item.nameEn === this.displayName)!;
    if (!this.plant) {
      print(`SunPatchPlantPot: no core plant definition for ${this.displayName}.`);
      return;
    }

    this.buildPot();
    this.buildFoliage();
    this.buildCard();
    this.buildRing();
    this.buildOffViewPointer();
    const audioObject = global.scene.createSceneObject(`${this.displayName} Sun Band Chime`);
    audioObject.layer = this.sceneObject.layer;
    audioObject.setParent(this.sceneObject);
    this.chime = audioObject.createComponent("Component.AudioComponent") as AudioComponent;
    this.chime.audioTrack = this.chimeTrack;
    this.chime.volume = 0.8;
    this.configurePinchDrag();
    this.createEvent("LateUpdateEvent").bind(() => {
      this.updatePositionAndSunHours();
      this.updateOffViewPointer();
    });
    this.updateCardText(this.sceneObject.getTransform().getWorldPosition());
  }

  public getInBand(): boolean { return this.inBand; }
  public getSunHoursValue(): number { return this.currentHours; }
  public getPlantId(): string { return this.plant ? this.plant.id : ""; }
  public getBedPosition(): { x: number; z: number } {
    const world = this.sceneObject.getTransform().getWorldPosition();
    return { x: world.x, z: -world.z };
  }
  public setBedPosition(x: number, z: number): void {
    this.sceneObject.getTransform().setWorldPosition(new vec3(x, 0, -z));
  }
  public getChimePlayCount(): number { return this.chimePlayCount; }
  public getRingMatchesBand(): boolean {
    return this.ringVisual && this.ringVisual.mainMaterial === (this.inBand ? this.inBandMaterial : this.outOfBandMaterial);
  }
  public getCardText(): string { return this.cardText ? this.cardText.text : ""; }
  public getOffViewPointerText(): string { return this.pointerText ? this.pointerText.text : ""; }
  public getOffViewPointerShown(): boolean { return this.pointerText && this.pointerText.getSceneObject().enabled; }

  private makeBuilder(): MeshBuilder {
    const builder = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3, normalized: true },
    ]);
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    return builder;
  }

  private ensureVisual(host: SceneObject, material: Material, builder: MeshBuilder): void {
    let visual = host.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!visual) visual = host.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = material;
    builder.updateMesh();
  }

  private buildPot(): void {
    const builder = this.makeBuilder();
    const profile = POT_PROFILE;
    const pCount = profile.length;
    const start = 0;
    for (let ring = 0; ring <= POT_SEGMENTS; ring++) {
      const theta = (ring / POT_SEGMENTS) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      for (let j = 0; j < pCount; j++) {
        const prev = profile[Math.max(0, j - 1)];
        const next = profile[Math.min(pCount - 1, j + 1)];
        const dx = next[0] - prev[0];
        const dy = next[1] - prev[1];
        const normLen = Math.hypot(dy, -dx) || 1;
        const nx = (dy / normLen) * c;
        const ny = -dx / normLen;
        const nz = (dy / normLen) * s;
        builder.appendVerticesInterleaved([profile[j][0] * c, profile[j][1], profile[j][0] * s, nx, ny, nz]);
      }
    }
    const indices: number[] = [];
    for (let ring = 0; ring < POT_SEGMENTS; ring++) {
      for (let j = 0; j < pCount - 1; j++) {
        const bl = start + ring * pCount + j;
        const br = start + ring * pCount + j + 1;
        const tl = start + (ring + 1) * pCount + j;
        const tr = start + (ring + 1) * pCount + j + 1;
        indices.push(bl, br, tr, bl, tr, tl);
      }
    }
    builder.appendIndices(indices);
    this.ensureVisual(this.potVisualHost, this.potMaterial, builder);
  }

  private buildFoliage(): void {
    const builder = this.makeBuilder();
    const indices: number[] = [];
    const addTriangleBothSides = (a: vec3, b: vec3, c: vec3): void => {
      const ab = b.sub(a);
      const ac = c.sub(a);
      let n = ab.cross(ac);
      if (n.length < 0.0001) n = new vec3(0, 0, 1);
      n = n.normalize();
      const start = builder.getVerticesCount();
      builder.appendVerticesInterleaved([a.x, a.y, a.z, n.x, n.y, n.z]);
      builder.appendVerticesInterleaved([b.x, b.y, b.z, n.x, n.y, n.z]);
      builder.appendVerticesInterleaved([c.x, c.y, c.z, n.x, n.y, n.z]);
      indices.push(start, start + 1, start + 2);

      const back = start + 3;
      builder.appendVerticesInterleaved([a.x, a.y, a.z, -n.x, -n.y, -n.z]);
      builder.appendVerticesInterleaved([c.x, c.y, c.z, -n.x, -n.y, -n.z]);
      builder.appendVerticesInterleaved([b.x, b.y, b.z, -n.x, -n.y, -n.z]);
      indices.push(back, back + 1, back + 2);
    };

    // Four broad leaves radiate from the stem, with both faces visible from a standing view.
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2 + Math.PI / 4;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const px = -dz;
      const pz = dx;
      const root = new vec3(0, 13, 0);
      const center = new vec3(dx * 7, 18, dz * 7);
      const tip = new vec3(dx * 15, 21, dz * 15);
      const left = new vec3(dx * 8 + px * 4, 19, dz * 8 + pz * 4);
      const right = new vec3(dx * 8 - px * 4, 19, dz * 8 - pz * 4);
      addTriangleBothSides(root, left, center);
      addTriangleBothSides(left, tip, center);
      addTriangleBothSides(center, tip, right);
      addTriangleBothSides(root, center, right);
    }

    // Small upright stem.
    const stemBase = builder.getVerticesCount();
    const stemProfile: [number, number][] = [[0.8, 12], [0.8, 21]];
    for (let ring = 0; ring <= 8; ring++) {
      const theta = ring / 8 * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      for (const y of [stemProfile[0][1], stemProfile[1][1]]) {
        builder.appendVerticesInterleaved([c * 0.8, y, s * 0.8, c, 0, s]);
      }
    }
    for (let ring = 0; ring < 8; ring++) {
      const a = stemBase + ring * 2;
      const b = a + 1;
      const c = stemBase + (ring + 1) * 2;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }

    builder.appendIndices(indices);
    this.ensureVisual(this.foliageHost, this.leafMaterial, builder);
  }

  private buildCard(): void {
    const builder = this.makeBuilder();
    const points = [
      [-19, -9, 0, 0, 0, 1],
      [19, -9, 0, 0, 0, 1],
      [19, 9, 0, 0, 0, 1],
      [-19, 9, 0, 0, 0, 1],
    ];
    for (const point of points) builder.appendVerticesInterleaved(point);
    builder.appendIndices([0, 1, 2, 0, 2, 3]);
    this.ensureVisual(this.cardHost, this.cardMaterial, builder);
  }

  private buildRing(): void {
    const ringObject = global.scene.createSceneObject(`${this.displayName} Sun Band Ring`);
    ringObject.layer = this.sceneObject.layer;
    ringObject.setParent(this.sceneObject);
    ringObject.getTransform().setLocalPosition(new vec3(0, 1.1, 0));
    const builder = new MeshBuilder([{ name: "position", components: 3 }]);
    builder.topology = MeshTopology.Lines;
    builder.indexType = MeshIndexType.UInt16;
    const segments = 48;
    for (let i = 0; i < segments; i++) {
      const a = Math.PI * 2 * i / segments;
      builder.appendVerticesInterleaved([18 * Math.cos(a), 0, 18 * Math.sin(a)]);
      const b = Math.PI * 2 * (i + 1) / segments;
      builder.appendVerticesInterleaved([18 * Math.cos(b), 0, 18 * Math.sin(b)]);
      builder.appendIndices([i * 2, i * 2 + 1]);
    }
    builder.updateMesh();
    this.ringVisual = ringObject.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    this.ringVisual.mesh = builder.getMesh();
    this.ringVisual.mainMaterial = this.outOfBandMaterial;
  }

  private buildOffViewPointer(): void {
    for (let i = 0; i < global.scene.getRootObjectsCount() && !this.pointerCamera; i++) {
      this.pointerCamera = this.findCamera(global.scene.getRootObject(i), 0);
    }
    if (!this.pointerCamera) {
      print(`SunPatchPlantPot: no camera found for edge pointer ${this.displayName}.`);
      return;
    }
    const pointerObject = global.scene.createSceneObject(`${this.displayName} Off View Pointer`);
    pointerObject.layer = this.pointerCamera.getSceneObject().layer;
    pointerObject.setParent(this.pointerCamera.getSceneObject());
    this.pointerText = pointerObject.createComponent("Component.Text") as Text;
    this.pointerText.size = 32;
    this.pointerText.weight = 700;
    this.pointerText.horizontalAlignment = 1;
    this.pointerText.verticalAlignment = 1;
    this.pointerText.textFill.color = new vec4(1, 0.62, 0.12, 1);
    pointerObject.enabled = false;
  }

  private findCamera(object: SceneObject, depth: number): Camera {
    if (depth > 32) return null;
    const camera = object.getComponent("Component.Camera") as Camera;
    if (camera) return camera;
    for (let i = 0; i < object.getChildrenCount(); i++) {
      const found = this.findCamera(object.getChild(i), depth + 1);
      if (found) return found;
    }
    return null;
  }

  private updateOffViewPointer(): void {
    if (!this.pointerCamera || !this.pointerText) return;
    const world = this.sceneObject.getTransform().getWorldPosition();
    const visible = this.pointerCamera.isSphereVisible(new vec3(world.x, world.y + 10, world.z), 8);
    const pointerObject = this.pointerText.getSceneObject();
    pointerObject.enabled = !visible;
    if (visible) return;

    const screen = this.pointerCamera.worldSpaceToScreenSpace(new vec3(world.x, world.y + 10, world.z));
    let dx = screen.x - 0.5;
    let dy = 0.5 - screen.y;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) dy = -1;
    const scale = Math.min(0.39 / Math.max(Math.abs(dx), 0.0001), 0.39 / Math.max(Math.abs(dy), 0.0001));
    let edgeX = Math.max(0.1, Math.min(0.9, 0.5 + dx * scale));
    let edgeY = Math.max(0.1, Math.min(0.9, 0.5 - dy * scale));
    const rightEdge = edgeX > 0.75;
    const leftEdge = edgeX < 0.25;
    const slot = this.displayName === "Chili" ? 0.3 : this.displayName === "Mint" ? 0.5 : 0.7;
    if (Math.abs(dx) >= Math.abs(dy)) {
      edgeY = slot;
      edgeX = rightEdge ? 0.76 : leftEdge ? 0.24 : edgeX;
      this.pointerText.horizontalAlignment = 1;
    } else {
      edgeX = slot;
      this.pointerText.horizontalAlignment = 1;
    }
    const arrow = this.arrowFor(dx, dy);
    if (this.inBand) {
      this.pointerText.text = `✓`;
      this.pointerText.textFill.color = new vec4(0.2, 1, 0.42, 1);
      this.pointerText.size = 42;
    } else {
      this.pointerText.text = `${arrow} ${this.displayName} ${this.currentHours.toFixed(2)} h`;
      this.pointerText.textFill.color = new vec4(1, 0.62, 0.12, 1);
      this.pointerText.size = 32;
    }
    pointerObject.getTransform().setWorldPosition(this.pointerCamera.screenSpaceToWorldSpace(new vec2(edgeX, edgeY), 60));
  }

  private arrowFor(dx: number, dy: number): string {
    const angle = Math.atan2(dy, dx);
    const index = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    return ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"][index];
  }

  private configurePinchDrag(): void {
    const collider = this.pinchTarget.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const shape = Shape.createBoxShape();
    shape.size = new vec3(22, 18, 22);
    collider.shape = shape;

    const interactable = this.pinchTarget.createComponent(Interactable.getTypeName()) as Interactable;
    interactable.targetingMode = 3;
    interactable.enableInstantDrag = true;

    const manipulation = this.pinchTarget.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    manipulation.setManipulateRoot(this.sceneObject.getTransform());
    manipulation.setCanTranslate(true);
    manipulation.setCanRotate(false);
    manipulation.setCanScale(false);
    manipulation.enableXTranslation = true;
    manipulation.enableYTranslation = false;
    manipulation.enableZTranslation = true;
    manipulation.enableStretchZ = false;
  }

  private updatePositionAndSunHours(): void {
    const transform = this.sceneObject.getTransform();
    const world = transform.getWorldPosition();
    const x = Math.max(0, Math.min(BED.widthEast, world.x));
    const worldZ = Math.max(-BED.depthSouth, Math.min(0, world.z));
    if (Math.abs(world.y) > 0.01 || Math.abs(world.x - x) > 0.01 || Math.abs(world.z - worldZ) > 0.01) {
      transform.setWorldPosition(new vec3(x, 0, worldZ));
    }

    const latitude = this.slice2Controller.getLatitude();
    if (Math.abs(x - this.lastX) >= 0.25 || Math.abs(-worldZ - this.lastZ) >= 0.25 || Math.abs(latitude - this.lastLatitude) >= 0.01) {
      this.updateCardText(new vec3(x, 0, worldZ));
    }
  }

  private updateCardText(world: vec3): void {
    const bedX = Math.max(0, Math.min(BED.widthEast, world.x));
    const bedZ = Math.max(0, Math.min(BED.depthSouth, -world.z));
    const latitude = this.slice2Controller.getLatitude();
    const hours = sunHoursAt(bedX, bedZ, latitude, DEMO.dayOfYear);
    const evaluation = evaluateHours(this.plant, hours);
    this.currentHours = hours;
    this.ringVisual.mainMaterial = evaluation.inBand ? this.inBandMaterial : this.outOfBandMaterial;
    if (this.hasBandState && !this.inBand && evaluation.inBand) {
      this.chime.play(1);
      this.chimePlayCount++;
    }
    this.hasBandState = true;
    this.inBand = evaluation.inBand;
    this.cardText.text = evaluation.inBand
      ? `${this.displayName}\n${hours.toFixed(2)} h`
      : `${this.displayName}\n${hours.toFixed(2)} h\n${evaluation.message}`;
    this.lastX = bedX;
    this.lastZ = bedZ;
    this.lastLatitude = latitude;
  }
}
