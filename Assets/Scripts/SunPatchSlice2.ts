// SunPatch Slice 2: connect the authored scene to SunPatchCore and show solar shadows.
// The solar calculations remain in SunPatchCore.ts; this component only maps and renders them.
import { DEMO, shadowShapes, sunPosition } from "./SunPatchCore";
import { Slider } from "UIKit.lspkg/Scripts/Components/Slider/Slider";
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { PLANTS, SunPatchGame } from "./SunPatchCore";

const CIRCLE_STEPS = 36;
const SURFACE_Y = 0.25;

interface PlantPotRuntime {
  getPlantId(): string;
  getBedPosition(): { x: number; z: number };
  setBedPosition(x: number, z: number): void;
}

@component
export class SunPatchSlice2 extends BaseScriptComponent {
  @input fillMaterial!: Material;
  @input edgeMaterial!: Material;
  @input panelHost!: SceneObject;
  @input cardMaterial!: Material;
  @input successTrack!: AudioTrackAsset;

  private game: SunPatchGame;
  private plantPots: PlantPotRuntime[] = [];
  private progressLabel: Text;
  private resetButton: Button;
  private successAudio: AudioComponent;
  private celebrationRoot: SceneObject;
  private celebrationText: Text;
  private wasReady = false;
  private successPlayCount = 0;

  private timeSlider: Slider;
  private latitudeSlider: Slider;
  private timeLabel: Text;
  private latitudeLabel: Text;
  private sunIcon: Text;
  private fillBuilder: MeshBuilder;
  private edgeBuilder: MeshBuilder;
  private fillVisual: RenderMeshVisual;
  private edgeVisual: RenderMeshVisual;
  private solarTime = 9;
  private latitude = DEMO.latitude;

  public getLatitude(): number {
    return this.latitude;
  }

  onAwake(): void {
    if (!this.fillMaterial || !this.edgeMaterial || !this.panelHost || !this.cardMaterial || !this.successTrack) {
      print("SunPatchSlice2: fillMaterial, edgeMaterial, panelHost, cardMaterial, and successTrack inputs are required.");
      return;
    }

    this.game = new SunPatchGame(DEMO.latitude, DEMO.dayOfYear);
    this.createShadowMeshes();
    this.createControls();
    this.createProgressAndReset();
    this.createCelebration();
    this.createSuccessAudio();
    this.updateReadoutsAndShadows();
    this.createEvent("LateUpdateEvent").bind(() => this.updateGameState());
  }

  public getReadyCount(): number { return this.game ? this.game.greenCount : 0; }
  public getProgressText(): string { return this.progressLabel ? this.progressLabel.text : ""; }
  public isCelebrationVisible(): boolean { return this.celebrationRoot ? this.celebrationRoot.enabled : false; }
  public getCelebrationText(): string { return this.celebrationText ? this.celebrationText.text : ""; }
  public getSuccessPlayCount(): number { return this.successPlayCount; }
  public isResetButtonReady(): boolean { return !!this.resetButton; }
  public getSolarTime(): number { return this.solarTime; }

  public setSolarTime(hour: number): void {
    this.solarTime = Math.max(6, Math.min(18, hour));
    if (this.timeSlider) this.timeSlider.currentValue = (this.solarTime - 6) / 12;
    this.updateReadoutsAndShadows();
  }

  public resetGarden(): void {
    this.scanForPots();
    for (const pot of this.plantPots) {
      const plant = PLANTS.find((item) => item.id === pot.getPlantId());
      if (plant) pot.setBedPosition(plant.start.x, plant.start.z);
    }
    this.game.reset();
    this.wasReady = false;
    if (this.progressLabel) this.progressLabel.text = "BED READY 0/3";
    if (this.celebrationRoot) this.celebrationRoot.enabled = false;
    this.updateGameState();
  }

  private createProgressAndReset(): void {
    this.progressLabel = this.createLabel("SunPatch Bed Ready Progress", new vec3(-65, -26, 0));
    this.progressLabel.size = 250;
    this.progressLabel.text = "BED READY 0/3";

    const buttonObject = global.scene.createSceneObject("SunPatch Reset Button");
    buttonObject.layer = this.panelHost.layer;
    buttonObject.setParent(this.panelHost);
    buttonObject.getTransform().setLocalPosition(new vec3(72, -25, 0));
    this.resetButton = buttonObject.createComponent(Button.getTypeName()) as Button;
    this.resetButton.size = new vec3(34, 11, 1);
    this.resetButton.setThemeOverride("System3");
    this.resetButton.initialize();
    this.resetButton.onTriggerUp.add(() => this.resetGarden());
    const resetLabelObject = global.scene.createSceneObject("SunPatch Reset Button Label");
    resetLabelObject.layer = this.panelHost.layer;
    resetLabelObject.setParent(buttonObject);
    resetLabelObject.getTransform().setLocalPosition(new vec3(0, 0, 1));
    const resetLabel = resetLabelObject.createComponent("Component.Text") as Text;
    resetLabel.text = "RESET";
    resetLabel.size = 210;
    resetLabel.weight = 700;
    resetLabel.horizontalAlignment = 1;
    resetLabel.verticalAlignment = 1;
    resetLabel.textFill.color = new vec4(1, 0.96, 0.82, 1);
  }

  private createCelebration(): void {
    this.celebrationRoot = global.scene.createSceneObject("SunPatch Bed Ready Celebration Card");
    this.celebrationRoot.layer = this.sceneObject.layer;
    this.celebrationRoot.setParent(this.sceneObject);
    this.celebrationRoot.getTransform().setWorldPosition(new vec3(150, 55, -100));
    const builder = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3, normalized: true },
    ]);
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    builder.appendVerticesInterleaved([-42, -15, 0, 0, 0, 1]);
    builder.appendVerticesInterleaved([42, -15, 0, 0, 0, 1]);
    builder.appendVerticesInterleaved([42, 15, 0, 0, 0, 1]);
    builder.appendVerticesInterleaved([-42, 15, 0, 0, 0, 1]);
    builder.appendIndices([0, 1, 2, 0, 2, 3]);
    builder.updateMesh();
    const visual = this.celebrationRoot.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = this.cardMaterial;

    const textObject = global.scene.createSceneObject("SunPatch Bed Ready Celebration Text");
    textObject.layer = this.sceneObject.layer;
    textObject.setParent(this.celebrationRoot);
    textObject.getTransform().setLocalPosition(new vec3(0, 0, 0.8));
    this.celebrationText = textObject.createComponent("Component.Text") as Text;
    this.celebrationText.text = "Bed Ready 3/3";
    this.celebrationText.size = 240;
    this.celebrationText.weight = 700;
    this.celebrationText.horizontalAlignment = 1;
    this.celebrationText.verticalAlignment = 1;
    this.celebrationText.textFill.color = new vec4(0.9, 1, 0.88, 1);
    this.celebrationRoot.enabled = false;
  }

  private createSuccessAudio(): void {
    const audioObject = global.scene.createSceneObject("SunPatch Bed Ready Success Audio");
    audioObject.layer = this.sceneObject.layer;
    audioObject.setParent(this.sceneObject);
    this.successAudio = audioObject.createComponent("Component.AudioComponent") as AudioComponent;
    this.successAudio.audioTrack = this.successTrack;
    this.successAudio.volume = 0.9;
  }

  private scanForPots(): void {
    this.plantPots = [];
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) this.collectPots(global.scene.getRootObject(i));
  }

  private collectPots(object: SceneObject): void {
    const components = object.getComponents("Component.ScriptComponent");
    for (const component of components) {
      const candidate = component as unknown as PlantPotRuntime;
      if (candidate.getPlantId && candidate.getBedPosition && candidate.setBedPosition &&
          this.plantPots.indexOf(candidate) < 0) this.plantPots.push(candidate);
    }
    for (let i = 0; i < object.getChildrenCount(); i++) this.collectPots(object.getChild(i));
  }

  private updateGameState(): void {
    if (this.plantPots.length !== 3) this.scanForPots();
    if (this.plantPots.length !== 3) return;
    this.game.latDeg = this.latitude;
    this.game.dayOfYear = DEMO.dayOfYear;
    for (const pot of this.plantPots) {
      const position = pot.getBedPosition();
      this.game.movePot(pot.getPlantId(), position.x, position.z);
    }
    const count = this.game.greenCount;
    const ready = this.game.bedReady;
    this.progressLabel.text = `BED READY ${count}/3`;
    this.progressLabel.textFill.color = ready
      ? new vec4(0.22, 1, 0.42, 1)
      : new vec4(1, 0.9, 0.68, 1);
    if (ready && !this.wasReady) {
      this.successAudio.play(1);
      this.successPlayCount++;
      this.celebrationText.text = "Bed Ready 3/3";
      this.celebrationRoot.enabled = true;
    } else if (!ready) {
      this.celebrationRoot.enabled = false;
    }
    this.wasReady = ready;
  }

  private createShadowMeshes(): void {
    const fillObject = global.scene.createSceneObject("SunPatch Dynamic Shadow Fills");
    fillObject.layer = this.sceneObject.layer;
    fillObject.setParent(this.sceneObject);
    this.fillVisual = fillObject.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    this.fillBuilder = new MeshBuilder([{ name: "position", components: 3 }]);
    this.fillBuilder.topology = MeshTopology.Triangles;
    this.fillBuilder.indexType = MeshIndexType.UInt16;
    this.fillVisual.mesh = this.fillBuilder.getMesh();
    this.fillVisual.mainMaterial = this.fillMaterial;

    const edgeObject = global.scene.createSceneObject("SunPatch Bright Shadow Edges");
    edgeObject.layer = this.sceneObject.layer;
    edgeObject.setParent(this.sceneObject);
    this.edgeVisual = edgeObject.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    this.edgeBuilder = new MeshBuilder([{ name: "position", components: 3 }]);
    this.edgeBuilder.topology = MeshTopology.Lines;
    this.edgeBuilder.indexType = MeshIndexType.UInt16;
    this.edgeVisual.mesh = this.edgeBuilder.getMesh();
    this.edgeVisual.mainMaterial = this.edgeMaterial;
  }

  private createControls(): void {
    this.timeSlider = this.createSlider("SunPatch Time Slider", new vec3(0, 0, 0), 0.25);
    this.timeSlider.onValueChange.add((value: number) => {
      this.solarTime = 6 + value * 12;
      this.updateReadoutsAndShadows();
    });

    this.latitudeSlider = this.createSlider("SunPatch Latitude Slider", new vec3(0, -13, 0), (DEMO.latitude + 60) / 120);
    this.latitudeSlider.onValueChange.add((value: number) => {
      this.latitude = -60 + value * 120;
      this.updateReadoutsAndShadows();
    });

    this.timeLabel = this.createLabel("SunPatch Time Readout", new vec3(0, 11, 0));
    this.latitudeLabel = this.createLabel("SunPatch Latitude Readout", new vec3(0, -6, 0));
    this.sunIcon = this.createLabel("SunPatch Sun Direction Icon", new vec3(0, 19, 0));
    this.sunIcon.size = 360;
    this.sunIcon.textFill.color = new vec4(1, 0.78, 0.28, 1);
  }

  private createSlider(name: string, localPosition: vec3, value: number): Slider {
    const sliderObject = global.scene.createSceneObject(name);
    sliderObject.layer = this.panelHost.layer;
    sliderObject.setParent(this.panelHost);
    sliderObject.getTransform().setLocalPosition(localPosition);
    const slider = sliderObject.createComponent(Slider.getTypeName()) as Slider;
    slider.size = new vec3(140, 9, 1);
    slider.setThemeOverride("System3");
    slider.currentValue = value;
    slider.initialize();
    return slider;
  }

  private createLabel(name: string, localPosition: vec3): Text {
    const labelObject = global.scene.createSceneObject(name);
    labelObject.layer = this.panelHost.layer;
    labelObject.setParent(this.panelHost);
    labelObject.getTransform().setLocalPosition(localPosition);
    const text = labelObject.createComponent("Component.Text") as Text;
    text.size = 400;
    text.weight = 700;
    text.textFill.color = new vec4(1, 0.96, 0.82, 1);
    return text;
  }

  private updateReadoutsAndShadows(): void {
    if (!this.timeSlider || !this.latitudeSlider) {
      return;
    }
    const hour = Math.round(this.solarTime);
    const minute = Math.round((this.solarTime - hour) * 60);
    this.timeLabel.text = `TIME  ${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}  06:00-18:00`;
    this.latitudeLabel.text = `LAT  ${this.latitude.toFixed(1)}°  -60°..60°`;

    const sun = sunPosition(this.latitude, DEMO.dayOfYear, this.solarTime);
    const arrows = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
    this.sunIcon.text = `☀ ${arrows[Math.round(sun.azimuthDeg / 45) % 8]} ${Math.round(sun.azimuthDeg)}°`;
    const direction = sun.azimuthDeg * Math.PI / 180;
    this.sunIcon.getSceneObject().getTransform().setLocalPosition(
      new vec3(Math.sin(direction) * 31, 19, -Math.cos(direction) * 10),
    );

    const shapes = shadowShapes(sun.elevationDeg, sun.azimuthDeg);
    this.rebuildFills(shapes.quads, shapes.circle);
    this.rebuildEdges(shapes.quads, shapes.circle);
  }

  private rebuildFills(quads: { x: number; z: number }[][], circle: { cx: number; cz: number; r: number } | null): void {
    const oldFillVertices = this.fillBuilder.getVerticesCount();
    const oldFillIndices = this.fillBuilder.getIndicesCount();
    if (oldFillVertices > 0) this.fillBuilder.eraseVertices(0, oldFillVertices);
    if (oldFillIndices > 0) this.fillBuilder.eraseIndices(0, oldFillIndices);
    let index = 0;
    for (const quad of quads) {
      for (const point of quad) {
        this.fillBuilder.appendVerticesInterleaved([point.x, SURFACE_Y, -point.z]);
      }
      // Reverse the source winding so the face normal points upward in world space.
      this.fillBuilder.appendIndices([index, index + 2, index + 1, index, index + 3, index + 2]);
      index += 4;
    }
    if (circle) {
      this.fillBuilder.appendVerticesInterleaved([circle.cx, SURFACE_Y, -circle.cz]);
      const center = index++;
      for (let i = 0; i < CIRCLE_STEPS; i++) {
        const angle = (Math.PI * 2 * i) / CIRCLE_STEPS;
        this.fillBuilder.appendVerticesInterleaved([
          circle.cx + circle.r * Math.cos(angle),
          SURFACE_Y,
          -(circle.cz + circle.r * Math.sin(angle)),
        ]);
      }
      for (let i = 0; i < CIRCLE_STEPS; i++) {
        this.fillBuilder.appendIndices([center, center + 1 + i, center + 1 + ((i + 1) % CIRCLE_STEPS)]);
      }
    }
    this.fillBuilder.updateMesh();
  }

  private rebuildEdges(quads: { x: number; z: number }[][], circle: { cx: number; cz: number; r: number } | null): void {
    const oldEdgeVertices = this.edgeBuilder.getVerticesCount();
    const oldEdgeIndices = this.edgeBuilder.getIndicesCount();
    if (oldEdgeVertices > 0) this.edgeBuilder.eraseVertices(0, oldEdgeVertices);
    if (oldEdgeIndices > 0) this.edgeBuilder.eraseIndices(0, oldEdgeIndices);
    let index = 0;
    for (const quad of quads) {
      for (const point of quad) {
        this.edgeBuilder.appendVerticesInterleaved([point.x, SURFACE_Y + 0.12, -point.z]);
      }
      for (let i = 0; i < 4; i++) {
        this.edgeBuilder.appendIndices([index + i, index + ((i + 1) % 4)]);
      }
      index += 4;
    }
    if (circle) {
      for (let i = 0; i < CIRCLE_STEPS; i++) {
        const angle = (Math.PI * 2 * i) / CIRCLE_STEPS;
        this.edgeBuilder.appendVerticesInterleaved([
          circle.cx + circle.r * Math.cos(angle),
          SURFACE_Y + 0.12,
          -(circle.cz + circle.r * Math.sin(angle)),
        ]);
      }
      for (let i = 0; i < CIRCLE_STEPS; i++) {
        this.edgeBuilder.appendIndices([index + i, index + ((i + 1) % CIRCLE_STEPS)]);
      }
    }
    this.edgeBuilder.updateMesh();
  }
}
