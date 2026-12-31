@component
export class OrbitDirector extends BaseScriptComponent {
    private objects: Record<string, SceneObject> = {};
    private earthAnchor!: SceneObject;
    private earthTilt!: SceneObject;
    private moon!: SceneObject;
    private terminatorRing: SceneObject | null = null;
    private markers: SceneObject[] = [];
    private hudDay!: Text;
    private hudHint!: Text;
    private hudSubtitle!: Text;
    private tiltLabel!: Text;

    private day = 79.0;
    private playing = true;
    private moonAngle = 0.65;
    private markerScales: number[] = [0.95, 0.95, 0.95, 0.95];
    private lastDayText = "";
    private lastHintText = "";
    private lastSubtitleText = "";
    private lastTiltLabel = "";

    private elapsed = 0;
    private quizActive = false;
    private feedbackActive = false;
    private quizIndex = 0;
    private quizScore = 0;
    private feedbackCorrect = false;
    private feedbackUntil = 0;

    // Tilt lab state: after Q3 learners compare 0°, 23.5° and 45° at the December solstice.
    private tiltLab = false;
    private transferActive = false;
    private transferFirstCorrect: boolean | null = null;
    private complete = false;
    private tiltDeg = 23.5;
    private targetTilt = 23.5;
    private zeroVisited = false;
    private fortyFiveVisited = false;
    private tiltHandle: SceneObject | null = null;
    private tiltKnob: SceneObject | null = null;
    private camera: Camera | null = null;
    private sceneRoot: SceneObject | null = null;
    private rootStart: vec3 | null = null;
    private rootShift = 0;
    private touchDraggingTilt = false;
    private pinchDraggingTilt = false;
    private pinchRayOrigin: vec3 | null = null;
    private pinchRayDir: vec3 | null = null;
    private latDots: SceneObject[] = [];
    private latDotLocals: vec3[] = [];
    private visibleLatDots = 0;
    private lastArcKey = "";

    private readonly quizDays = [172, 265, 355];
    private readonly quizCorrect = [0, 0, 1];
    private readonly latitude = 40.0;

    static daylightHours(day: number, tiltDeg: number, latitudeDeg: number = 40.0): number {
        const d = ((day - 1) % 365 + 365) % 365 + 1;
        // Piecewise solar longitude through the four astronomical anchors keeps the
        // equinoxes at 12.0 h while the declination itself comes from the tilt.
        const dd = d < 79 ? d + 365 : d;
        let lambdaDeg = 0;
        if (dd < 172) lambdaDeg = (dd - 79) / 93 * 90;
        else if (dd < 265) lambdaDeg = 90 + (dd - 172) / 93 * 90;
        else if (dd < 355) lambdaDeg = 180 + (dd - 265) / 90 * 90;
        else lambdaDeg = 270 + (dd - 355) / 89 * 90;
        const declination = Math.asin(Math.sin(tiltDeg * Math.PI / 180) * Math.sin(lambdaDeg * Math.PI / 180));
        const lat = latitudeDeg * Math.PI / 180;
        const cosH = Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(declination)));
        return 24 * Math.acos(cosH) / Math.PI;
    }

    onAwake(): void {
        const root = this.sceneObject.getParent();
        this.sceneRoot = root || null;
        if (root) {
            this.collect(root);
            this.rootStart = root.getTransform().getLocalPosition();
        }

        this.earthAnchor = this.objects["EarthAnchor"];
        this.earthTilt = this.objects["EarthTilt"];
        this.moon = this.objects["Moon"];
        this.terminatorRing = this.objects["TerminatorRing"] || null;
        this.tiltHandle = this.objects["TiltHandle"] || null;
        this.tiltKnob = this.objects["TiltKnob"] || null;
        this.camera = this.findCamera();
        if (this.tiltHandle) this.tiltHandle.enabled = false;

        const hudDayObj = this.objects["HudDay"];
        if (hudDayObj) {
            const comp = hudDayObj.getComponent("Component.Text");
            if (comp) this.hudDay = comp;
        }
        const hudHintObj = this.objects["HudHint"];
        if (hudHintObj) {
            const comp = hudHintObj.getComponent("Component.Text");
            if (comp) this.hudHint = comp;
        }
        const hudSubtitleObj = this.objects["HudSubtitle"];
        if (hudSubtitleObj) {
            const comp = hudSubtitleObj.getComponent("Component.Text");
            if (comp) this.hudSubtitle = comp;
        }
        const tiltLabelObj = this.objects["LabelTilt"];
        if (tiltLabelObj) {
            const comp = tiltLabelObj.getComponent("Component.Text");
            if (comp) this.tiltLabel = comp;
        }

        const markerNames = ["MarkerDec", "MarkerMar", "MarkerJun", "MarkerSep"];
        for (let i = 0; i < markerNames.length; i++) {
            const m = this.objects[markerNames[i]];
            if (m) this.markers.push(m);
        }
        for (let i = 0; i < 24; i++) {
            const name = "Lat40Dot" + (i < 10 ? "0" : "") + i;
            const dot = this.objects[name];
            if (dot) {
                this.latDots.push(dot);
                this.latDotLocals.push(dot.getTransform().getLocalPosition());
            }
        }

        this.bindInput();
        this.refreshHint();
        this.updateOrbit(0);
        this.updateLessonText(79);

        this.createEvent("UpdateEvent").bind((event: UpdateEvent) => {
            this.updateOrbit(event.getDeltaTime());
        });
        print("OrbitLab ready: " + Object.keys(this.objects).length + " objects; daylight 172="
            + OrbitDirector.daylightHours(172, 23.5).toFixed(1) + "h 355="
            + OrbitDirector.daylightHours(355, 23.5).toFixed(1) + "h");
    }

    private collect(obj: SceneObject): void {
        this.objects[obj.name] = obj;
        const n = obj.getChildrenCount();
        for (let i = 0; i < n; i++) {
            this.collect(obj.getChild(i));
        }
    }

    private findCamera(): Camera | null {
        const scan = (obj: SceneObject): Camera | null => {
            const comp = obj.getComponent("Component.Camera");
            if (comp) return comp;
            for (let i = 0; i < obj.getChildrenCount(); i++) {
                const hit = scan(obj.getChild(i));
                if (hit) return hit;
            }
            return null;
        };
        try {
            for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
                const hit = scan(global.scene.getRootObject(i));
                if (hit) return hit;
            }
        } catch (e) {
            print("OrbitLab camera lookup note: " + e);
        }
        return null;
    }

    private bindInput(): void {
        try {
            const tapEvent = this.createEvent("TapEvent");
            tapEvent.bind((event: TapEvent) => {
                const pos = event.getTapPosition();
                if (this.feedbackActive) {
                    this.finishFeedback();
                    return;
                }
                if (this.transferActive) {
                    this.answerTransfer(pos.x < 0.5 ? 0 : 1);
                    return;
                }
                if (this.quizActive) {
                    this.answerQuiz(pos.x < 0.5 ? 0 : 1);
                    return;
                }
                if (this.tiltLab) {
                    // Tilt Lab is driven by the visible knob drag, not by screen tap zones.
                    return;
                }
                this.advanceMonth();
            });
        } catch (e) {
            print("OrbitLab tap init note: " + e);
        }

        try {
            this.createEvent("TouchStartEvent").bind((event: TouchStartEvent) => {
                if (!this.tiltLab) return;
                const pos = event.getTouchPosition();
                if (this.tiltTrackHit(pos)) {
                    this.touchDraggingTilt = true;
                    this.applyTiltAtScreen(pos);
                }
            });
            this.createEvent("TouchMoveEvent").bind((event: TouchMoveEvent) => {
                if (this.touchDraggingTilt) this.applyTiltAtScreen(event.getTouchPosition());
            });
            this.createEvent("TouchEndEvent").bind(() => {
                if (this.touchDraggingTilt) {
                    this.touchDraggingTilt = false;
                    this.finishTiltDrag();
                }
            });
        } catch (e) {
            print("OrbitLab touch init note: " + e);
        }

        try {
            const gm: any = require("LensStudio:GestureModule");
            const hand = gm.HandType || { Left: 0, Right: 1 };
            const onLeftPinch = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.transferActive) { this.answerTransfer(0); return; }
                if (this.quizActive) { this.answerQuiz(0); return; }
                if (this.tiltLab) { this.beginPinchTilt(); return; }
                this.advanceMonth();
            };
            const onRightPinch = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.transferActive) { this.answerTransfer(1); return; }
                if (this.quizActive) { this.answerQuiz(1); return; }
                if (this.tiltLab) { this.beginPinchTilt(); return; }
                this.advanceMonth();
            };
            const onPalm = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.transferActive) { return; }
                if (this.quizActive) { return; }
                if (this.tiltLab) { this.selectTilt(23.5); return; }
                this.togglePlay();
            };
            gm.getPinchDownEvent(hand.Left).add(onLeftPinch);
            gm.getPinchDownEvent(hand.Right).add(onRightPinch);
            gm.getPalmTapDownEvent(hand.Left).add(onPalm);
            gm.getPalmTapDownEvent(hand.Right).add(onPalm);
            const onPinchUp = (): void => {
                if (this.tiltLab) this.endPinchTilt();
            };
            gm.getPinchUpEvent(hand.Left).add(onPinchUp);
            gm.getPinchUpEvent(hand.Right).add(onPinchUp);
            const onTarget = (args: any): void => {
                if (!args || !args.isValid || !args.handIntendsToTarget) return;
                this.pinchRayOrigin = args.rayOriginInWorld;
                this.pinchRayDir = args.rayDirectionInWorld;
                if (this.tiltLab && this.pinchDraggingTilt) this.applyPinchTilt();
            };
            gm.getTargetingDataEvent(hand.Left).add(onTarget);
            gm.getTargetingDataEvent(hand.Right).add(onTarget);
        } catch (e) {
            print("OrbitLab gesture init note: " + e);
        }
    }

    private advanceMonth(): void {
        if (this.tiltLab || this.complete || this.transferActive) return;
        this.day += 30.44;
        this.updateOrbit(0);
    }

    private togglePlay(): void {
        if (this.tiltLab || this.complete || this.transferActive) return;
        this.playing = !this.playing;
        this.refreshHint();
    }

    private maybeStartQuiz(d: number): void {
        if (this.quizIndex >= this.quizDays.length) return;
        const target = this.quizDays[this.quizIndex];
        if (d >= target && d <= target + 45) {
            this.quizActive = true;
            this.feedbackActive = false;
            this.playing = false;
            // Snap the orbit to the checkpoint so the HUD, equation and question agree
            // even when a tap/pinch skips across the exact anchor day.
            this.day = target;
            this.updateOrbit(0);
            this.showQuiz();
            this.refreshHint();
            print("OrbitLab quiz " + (this.quizIndex + 1) + " start at day " + Math.round(target));
        }
    }

    private showQuiz(): void {
        const prompts = [
            "QUIZ 1/3  ·  JUNE SOLSTICE\nWhy 14.9 h at 40°N?\nTAP LEFT = A  ·  RIGHT = B",
            "QUIZ 2/3  ·  SEP EQUINOX\nWhat happens at 40°N today?\nTAP LEFT = A  ·  RIGHT = B",
            "QUIZ 3/3  ·  TILT TEST\nWhat if Earth's tilt were 0°?\nTAP LEFT = A  ·  RIGHT = B"
        ];
        const options = [
            "A  North Pole tilts toward Sun\nB  Earth is closer to Sun",
            "A  Day and night are equal\nB  Sun is overhead at 40°N",
            "A  Still 9.1 h in winter\nB  No tilt: about 12 h all year"
        ];
        this.setSubtitle(prompts[this.quizIndex]);
        this.setHint(options[this.quizIndex]);
    }

    private answerQuiz(choice: number): void {
        if (!this.quizActive) return;
        this.feedbackCorrect = choice === this.quizCorrect[this.quizIndex];
        if (this.feedbackCorrect) this.quizScore += 1;
        this.quizActive = false;
        this.feedbackActive = true;
        this.feedbackUntil = this.elapsed + 5.0;
        this.showFeedback();
        this.setHint("TAP OR PINCH TO CONTINUE");
        print("OrbitLab quiz " + (this.quizIndex + 1) + " answer " + choice
            + (this.feedbackCorrect ? " correct" : " wrong") + " score " + this.quizScore);
    }

    private showFeedback(): void {
        const messages = [
            [
                "CORRECT  ·  " + this.quizScore + "/3\nTilt toward Sun -> direct light",
                "NOT QUITE  ·  " + this.quizScore + "/3\nJune: North Pole tilts toward Sun"
            ],
            [
                "CORRECT  ·  " + this.quizScore + "/3\nTerminator is pole to pole -> 12 h",
                "NOT QUITE  ·  " + this.quizScore + "/3\nEquinox: terminator cuts both poles"
            ],
            [
                "CORRECT  ·  " + this.quizScore + "/3\nAt 0° tilt the terminator stays pole to pole",
                "NOT QUITE  ·  " + this.quizScore + "/3\nAt 0° tilt: no tilt-driven seasons"
            ]
        ];
        const pair = messages[this.quizIndex];
        this.setSubtitle(pair[this.feedbackCorrect ? 0 : 1]);
    }

    private finishFeedback(): void {
        if (!this.feedbackActive) return;
        this.feedbackActive = false;
        this.quizIndex += 1;
        if (this.quizIndex >= this.quizDays.length) {
            this.startTiltLab();
            return;
        }
        this.playing = true;
        this.refreshHint();
    }

    private startTiltLab(): void {
        this.tiltLab = true;
        this.transferActive = false;
        this.transferFirstCorrect = null;
        this.complete = false;
        this.playing = false;
        this.day = 355;
        this.targetTilt = 23.5;
        this.zeroVisited = false;
        this.fortyFiveVisited = false;
        this.touchDraggingTilt = false;
        this.pinchDraggingTilt = false;
        this.setSubtitle("TILT LAB  ·  DEC SOLSTICE\nBright = day side · dim = night side");
        this.setHint("DRAG THE KNOB  ·  PINCH TO TILT");
        if (this.tiltHandle) this.tiltHandle.enabled = true;
        this.updateOrbit(0);
        print("OrbitLab tilt lab start at day 355");
    }

    private clampTilt(value: number): number {
        return Math.max(0, Math.min(45, value));
    }

    private tiltFraction(value: number): number {
        return this.clampTilt(value) / 45;
    }

    private applyTiltValue(value: number): void {
        if (!this.tiltLab) return;
        let v = this.clampTilt(value);
        if (v <= 2.0) v = 0;
        if (v >= 43.0) v = 45;
        if (Math.abs(v - 23.5) <= 2.2) v = 23.5;
        if (v <= 0.01) this.zeroVisited = true;
        if (v >= 44.99) this.fortyFiveVisited = true;
        this.targetTilt = v;
        const h = OrbitDirector.daylightHours(355, v, this.latitude);
        if (v <= 0.01) {
            this.setSubtitle("TILT 0°  ·  DEC SOLSTICE\n12.0 h  ·  No tilt-driven seasons");
        } else if (v >= 44.99) {
            this.setSubtitle("TILT 45°  ·  DEC SOLSTICE\nDaylight 4.4 h  ·  Extreme seasons");
        } else {
            this.setSubtitle("TILT " + v.toFixed(1) + "°  ·  DEC SOLSTICE\nDaylight " + h.toFixed(1) + " h at 40°N");
        }
        if (v === 23.5 && this.zeroVisited && this.fortyFiveVisited) {
            this.setHint("CENTER 23.5°  ·  RELEASE TO FINISH");
        } else if (this.zeroVisited && this.fortyFiveVisited) {
            this.setHint("BOTH TRIED  ·  DRAG TO CENTER 23.5°");
        } else if (v <= 0.01) {
            this.setHint("DRAG RIGHT TO 45°");
        } else if (v >= 44.99) {
            this.setHint("DRAG LEFT TO 0°");
        } else {
            this.setHint("DRAG THE KNOB  ·  PINCH TO TILT");
        }
    }

    private finishTiltDrag(): void {
        if (!this.tiltLab) return;
        if (this.zeroVisited && this.fortyFiveVisited && Math.abs(this.targetTilt - 23.5) <= 2.6) {
            this.completeTiltLab();
        }
    }

    private tiltTrackHit(pos: vec2): boolean {
        if (this.camera) {
            const a = this.objects["TiltTick0"];
            const b = this.objects["TiltTick6"];
            if (a && b) {
                const pa = this.camera.worldSpaceToScreenSpace(a.getTransform().getWorldPosition());
                const pb = this.camera.worldSpaceToScreenSpace(b.getTransform().getWorldPosition());
                const left = Math.min(pa.x, pb.x) - 0.07;
                const right = Math.max(pa.x, pb.x) + 0.07;
                const midY = (pa.y + pb.y) / 2;
                return pos.x >= left && pos.x <= right && Math.abs(pos.y - midY) <= 0.11;
            }
        }
        return pos.x >= 0.2 && pos.x <= 0.8 && pos.y >= 0.4 && pos.y <= 0.7;
    }

    private applyTiltAtScreen(pos: vec2): void {
        if (!this.camera) return;
        const a = this.objects["TiltTick0"];
        const b = this.objects["TiltTick6"];
        if (!a || !b) return;
        const pa = this.camera.worldSpaceToScreenSpace(a.getTransform().getWorldPosition());
        const pb = this.camera.worldSpaceToScreenSpace(b.getTransform().getWorldPosition());
        const dx = pb.x - pa.x;
        if (Math.abs(dx) < 0.0001) return;
        this.applyTiltValue(((pos.x - pa.x) / dx) * 45);
    }

    private beginPinchTilt(): void {
        this.pinchDraggingTilt = true;
        this.applyPinchTilt();
    }

    private endPinchTilt(): void {
        if (this.pinchDraggingTilt) {
            this.pinchDraggingTilt = false;
            this.finishTiltDrag();
        }
    }

    private applyPinchTilt(): void {
        if (!this.pinchRayOrigin || !this.pinchRayDir) return;
        const a = this.objects["TiltTick0"];
        const b = this.objects["TiltTick6"];
        if (!a || !b) return;
        const A = a.getTransform().getWorldPosition();
        const B = b.getTransform().getWorldPosition();
        const P = this.pinchRayOrigin;
        const d = this.pinchRayDir;
        const u = B.sub(A);
        const w0 = P.sub(A);
        const aa = d.dot(d);
        const bb = d.dot(u);
        const cc = u.dot(u);
        const dd = d.dot(w0);
        const ee = u.dot(w0);
        const denom = aa * cc - bb * bb;
        if (Math.abs(denom) < 0.00001) return;
        const sRay = (bb * ee - cc * dd) / denom;
        let sSeg = (aa * ee - bb * dd) / denom;
        sSeg = Math.max(0, Math.min(1, sSeg));
        const hitRay = P.add(d.uniformScale(sRay));
        const hitSeg = A.add(u.uniformScale(sSeg));
        if (hitRay.distance(hitSeg) <= 1.6) {
            this.applyTiltValue(sSeg * 45);
        }
    }

    private selectTilt(value: number): void {
        if (!this.tiltLab) return;
        if (value === 23.5) {
            if (!this.zeroVisited || !this.fortyFiveVisited) {
                this.setHint("TRY 0° AND 45° FIRST\nPALM TAP RESETS 23.5°");
                return;
            }
            this.completeTiltLab();
            return;
        }
        this.applyTiltValue(value);
    }

    private completeTiltLab(): void {
        this.tiltLab = false;
        this.complete = false;
        this.transferActive = true;
        this.transferFirstCorrect = null;
        this.playing = false;
        this.targetTilt = 23.5;
        this.day = 355;
        if (this.tiltHandle) this.tiltHandle.enabled = false;
        this.touchDraggingTilt = false;
        this.pinchDraggingTilt = false;
        this.updateOrbit(0);
        this.setSubtitle("TRANSFER  ·  STILL DECEMBER  ·  40°S\nWhat daylight at 40°S?\nTAP LEFT = A  ·  RIGHT = B");
        this.setHint("A  9.1 h    ·    B  14.9 h");
        print("OrbitLab transfer quiz start · 40S December");
    }

    private answerTransfer(choice: number): void {
        if (!this.transferActive) return;
        this.transferActive = false;
        this.transferFirstCorrect = choice === 1;
        this.complete = true;
        this.playing = false;
        this.targetTilt = 23.5;
        this.setSubtitle(this.completionText());
        this.setHint("TILT CONTROLS SEASONS");
        print("OrbitLab transfer answer " + choice
            + (this.transferFirstCorrect ? " correct" : " wrong")
            + " · lesson complete score " + this.quizScore
            + " · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=" + OrbitDirector.daylightHours(355, 23.5).toFixed(1));
    }

    private completionText(): string {
        const mark = this.transferFirstCorrect === true ? "first try OK" : "first try missed · answer 14.9 h";
        return "LESSON COMPLETE  ·  " + this.quizScore + "/3\n0° -> 12.0 h  ·  45° -> 4.4 h\n40°S in Dec -> 14.9 h · " + mark;
    }

    // Public hooks used by the CLAD/LEAF contract scenario to test the tilt experiment.
    public testEnterTiltLab(): void {
        this.startTiltLab();
    }

    public testSelectTilt(value: number): void {
        this.selectTilt(value);
    }

    public testResetLesson(): void {
        this.day = 79.0;
        this.playing = true;
        this.quizIndex = 0;
        this.quizScore = 0;
        this.quizActive = false;
        this.feedbackActive = false;
        this.feedbackCorrect = false;
        this.tiltLab = false;
        this.transferActive = false;
        this.transferFirstCorrect = null;
        this.complete = false;
        this.tiltDeg = 23.5;
        this.targetTilt = 23.5;
        this.zeroVisited = false;
        this.fortyFiveVisited = false;
        this.touchDraggingTilt = false;
        this.pinchDraggingTilt = false;
        if (this.tiltHandle) this.tiltHandle.enabled = false;
        this.updateOrbit(0);
        this.updateLessonText(79);
        this.refreshHint();
    }

    public testEnterQuiz(index: number): void {
        this.quizIndex = index;
        this.quizActive = true;
        this.feedbackActive = false;
        this.feedbackCorrect = false;
        this.tiltLab = false;
        this.transferActive = false;
        this.transferFirstCorrect = null;
        this.complete = false;
        this.playing = false;
        this.day = this.quizDays[index];
        this.updateOrbit(0);
        this.showQuiz();
        this.refreshHint();
    }

    public testAnswerQuiz(choice: number): void {
        this.answerQuiz(choice);
    }

    public testAnswerTransfer(choice: number): void {
        this.answerTransfer(choice);
    }

    public testFinishFeedback(): void {
        this.finishFeedback();
    }

    private updateLatitudeArc(): void {
        if (!this.earthAnchor || !this.earthTilt || this.latDots.length === 0) return;
        const key = Math.round(this.tiltDeg * 2) + ":" + Math.round(this.day / 5);
        if (key === this.lastArcKey) return;
        this.lastArcKey = key;
        const d = ((this.day - 1) % 365 + 365) % 365 + 1;
        const yearAngle = (90 + ((d - 79) / 365) * 360) * Math.PI / 180;
        const R = 15.0;
        const ex = R * Math.cos(yearAngle);
        const ey = R * Math.sin(yearAngle) * 0.407;
        const ez = R * Math.sin(yearAngle) * 0.914;
        const len = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (len < 0.001) return;
        const tx = -ex / len, ty = -ey / len, tz = -ez / len;
        // EarthTilt's local +Z rotation is applied with the opposite sign in this scene's Z-up frame.
        const a = -this.tiltDeg * Math.PI / 180;
        const ca = Math.cos(a), sa = Math.sin(a);
        let visible = 0;
        for (let i = 0; i < this.latDots.length; i++) {
            const local = this.latDotLocals[i];
            const xr = local.x * ca - local.y * sa;
            const yr = local.x * sa + local.y * ca;
            const day = xr * tx + yr * ty + local.z * tz > 0;
            const s = day ? 0.19 : 0.055;
            this.latDots[i].getTransform().setLocalScale(new vec3(s, s, s));
            if (day) visible++;
        }
        this.visibleLatDots = visible;
    }

    public testLatitudeArcDots(tiltValue: number): number {
        this.playing = false;
        this.tiltDeg = tiltValue;
        this.targetTilt = tiltValue;
        this.lastArcKey = "";
        if (this.earthTilt) {
            this.earthTilt.getTransform().setLocalRotation(
                quat.fromEulerAngles(0, 0, tiltValue * Math.PI / 180)
            );
        }
        this.updateLatitudeArc();
        return this.visibleLatDots;
    }

    public testState(): any {
        return {
            quizIndex: this.quizIndex,
            quizScore: this.quizScore,
            quizActive: this.quizActive,
            feedbackActive: this.feedbackActive,
            feedbackCorrect: this.feedbackCorrect,
            tiltLab: this.tiltLab,
            transferActive: this.transferActive,
            transferFirstCorrect: this.transferFirstCorrect,
            complete: this.complete,
            targetTilt: this.targetTilt,
            zeroVisited: this.zeroVisited,
            fortyFiveVisited: this.fortyFiveVisited,
            tiltDeg: this.tiltDeg,
            handleVisible: !!(this.tiltHandle && this.tiltHandle.enabled),
            touchDragging: this.touchDraggingTilt,
            pinchDragging: this.pinchDraggingTilt,
            visibleLatDots: this.visibleLatDots,
            totalLatDots: this.latDots.length
        };
    }

    public testDragTiltTo(fraction: number): void {
        this.applyTiltValue(Math.max(0, Math.min(1, fraction)) * 45);
    }

    public testEndTiltDrag(): void {
        this.touchDraggingTilt = false;
        this.pinchDraggingTilt = false;
        this.finishTiltDrag();
    }

    public testBeginTouchDragAt(x: number, y: number): boolean {
        const pos = new vec2(x, y);
        if (!this.tiltTrackHit(pos)) return false;
        this.touchDraggingTilt = true;
        this.applyTiltAtScreen(pos);
        return true;
    }

    public testMoveTouchDragTo(x: number, y: number): void {
        if (this.touchDraggingTilt) this.applyTiltAtScreen(new vec2(x, y));
    }

    public testPinchTowardWorld(point: vec3): boolean {
        if (!this.camera) return false;
        const origin = this.camera.getSceneObject().getTransform().getWorldPosition();
        const dir = point.sub(origin).normalize();
        this.pinchRayOrigin = origin;
        this.pinchRayDir = dir;
        this.beginPinchTilt();
        return this.pinchDraggingTilt;
    }

    public testEndPinch(): void {
        this.endPinchTilt();
    }

    public testHandleScreen(): any {
        if (!this.camera) return { camera: false };
        const a = this.objects["TiltTick0"];
        const b = this.objects["TiltTick6"];
        if (!a || !b) return { camera: true, objects: false };
        const pa = this.camera.worldSpaceToScreenSpace(a.getTransform().getWorldPosition());
        const pb = this.camera.worldSpaceToScreenSpace(b.getTransform().getWorldPosition());
        return { camera: true, ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y };
    }

    private setSubtitle(text: string): void {
        if (text !== this.lastSubtitleText && this.hudSubtitle) {
            this.hudSubtitle.text = text;
            this.lastSubtitleText = text;
        }
    }

    private setHint(text: string): void {
        if (text !== this.lastHintText && this.hudHint) {
            this.hudHint.text = text;
            this.lastHintText = text;
        }
    }

    private refreshHint(): void {
        if (this.transferActive) {
            this.setHint("A  9.1 h    ·    B  14.9 h");
            return;
        }
        if (this.quizActive) {
            this.showQuiz();
            return;
        }
        if (this.feedbackActive) {
            this.setHint("TAP OR PINCH TO CONTINUE");
            return;
        }
        if (this.tiltLab) {
            this.setHint(this.zeroVisited && this.fortyFiveVisited
                ? "BOTH TRIED  ·  DRAG TO CENTER 23.5°"
                : "DRAG THE KNOB  ·  PINCH TO TILT");
            return;
        }
        if (this.complete) {
            this.setHint("TILT CONTROLS SEASONS");
            return;
        }
        const txt = this.playing
            ? "PINCH  +1 MONTH\nPALM TAP  PAUSE"
            : "PINCH  +1 MONTH\nPALM TAP  RESUME";
        this.setHint(txt);
    }

    private updateLessonText(d: number): void {
        if (this.transferActive) return;
        if (this.complete) {
            this.setSubtitle(this.completionText());
            return;
        }
        let txt = "";
        if (d >= 79 && d < 172) {
            txt = "North Pole leans toward the Sun\n40°N: direct light, longer days";
        } else if (d >= 172 && d < 265) {
            txt = "North Pole starts tilting away\n40°N days shorten toward equinox";
        } else if (d >= 265 && d < 355) {
            txt = "Equinox: terminator cuts both poles\n40°N: day and night nearly equal";
        } else {
            txt = "North Pole tilts away from the Sun\n40°N: 9.1 h of oblique daylight";
        }
        this.setSubtitle(txt);
    }

    private updateOrbit(dt: number): void {
        this.elapsed += dt;
        if (this.feedbackActive && this.elapsed >= this.feedbackUntil) {
            this.finishFeedback();
        }
        if (this.playing) {
            this.day += dt * 10.0;
            this.moonAngle += dt * 0.95;
        }

        // The axis keeps a fixed direction in space; only the experiment changes its tilt.
        const k = dt <= 0 ? 1 : Math.min(1, dt * 5);
        this.tiltDeg += (this.targetTilt - this.tiltDeg) * k;
        if (Math.abs(this.targetTilt - this.tiltDeg) < 0.02) this.tiltDeg = this.targetTilt;
        if (this.earthTilt) {
            this.earthTilt.getTransform().setLocalRotation(
                quat.fromEulerAngles(0, 0, this.tiltDeg * Math.PI / 180)
            );
        }
        this.updateLatitudeArc();
        if (this.tiltHandle) {
            this.tiltHandle.enabled = this.tiltLab;
            if (this.tiltKnob) {
                const f = this.tiltFraction(this.tiltDeg);
                this.tiltKnob.getTransform().setLocalPosition(new vec3(-3 + 6 * f, 0.02, 0.2));
                const pulse = 0.4 + (this.touchDraggingTilt || this.pinchDraggingTilt ? 0.08 : 0.03 * Math.sin(this.elapsed * 4));
                this.tiltKnob.getTransform().setLocalScale(new vec3(pulse, pulse, pulse));
            }
        }
        if (this.tiltLabel) {
            const rounded = Math.round(this.tiltDeg * 10) / 10;
            const label = (Math.abs(rounded - Math.round(rounded)) < 0.05
                ? Math.round(rounded).toString() : rounded.toFixed(1)) + "° AXIS TILT";
            if (label !== this.lastTiltLabel) {
                this.tiltLabel.text = label;
                this.lastTiltLabel = label;
            }
        }

        const d = ((this.day - 1) % 365 + 365) % 365 + 1;
        const yearAngle = (90 + ((d - 79) / 365) * 360) * Math.PI / 180;
        const R = 15.0;
        const cx = Math.cos(yearAngle);
        const sx = Math.sin(yearAngle);
        const orbitY = 0.407;
        const orbitZ = 0.914;

        const rootTarget = (this.tiltLab || this.complete) ? -3.5 : 0.0;
        this.rootShift += (rootTarget - this.rootShift) * (dt <= 0 ? 1 : Math.min(1, dt * 4));
        if (this.sceneRoot && this.rootStart) {
            this.sceneRoot.getTransform().setLocalPosition(
                new vec3(this.rootStart.x + this.rootShift, this.rootStart.y, this.rootStart.z)
            );
        }
        if (this.earthAnchor) {
            this.earthAnchor.getTransform().setLocalPosition(
                new vec3(R * cx, R * sx * orbitY, R * sx * orbitZ)
            );
            if (this.terminatorRing) {
                // Keep the day/night boundary perpendicular to the Earth-Sun line.
                const len = Math.sqrt(
                    (R * cx) * (R * cx) + (R * sx * orbitY) * (R * sx * orbitY) + (R * sx * orbitZ) * (R * sx * orbitZ)
                );
                const fx = -(R * cx) / len;
                const fy = -(R * sx * orbitY) / len;
                const fz = -(R * sx * orbitZ) / len;
                const up = Math.abs(fy) > 0.95 ? new vec3(1, 0, 0) : new vec3(0, 1, 0);
                this.terminatorRing.getTransform().setLocalRotation(quat.lookAt(new vec3(fx, fy, fz), up));
            }
        }
        if (this.moon) {
            const rm = 4.3;
            const phi = this.moonAngle;
            this.moon.getTransform().setLocalPosition(
                new vec3(rm * Math.cos(phi), rm * Math.sin(phi) * orbitY, rm * Math.sin(phi) * orbitZ)
            );
        }

        // Season markers: Dec, Mar, Jun, Sep; pulse the one matching the current part of the year.
        const markerDays = [355, 79, 172, 265];
        for (let i = 0; i < this.markers.length; i++) {
            let diff = Math.abs(d - markerDays[i]);
            diff = Math.min(diff, 365 - diff);
            const target = diff <= 10 ? 1.48 : 0.88;
            const mk = dt <= 0 ? 1 : Math.min(1, dt * 6);
            this.markerScales[i] += (target - this.markerScales[i]) * mk;
            const s = this.markerScales[i];
            this.markers[i].getTransform().setLocalScale(new vec3(s, s, s));
        }

        if (this.playing && !this.quizActive && !this.feedbackActive && !this.tiltLab && !this.complete) {
            this.maybeStartQuiz(d);
        }
        if (!this.quizActive && !this.feedbackActive && !this.tiltLab) {
            this.updateLessonText(d);
        }

        if (this.hudDay) {
            const txt = this.buildDayText(d);
            if (txt !== this.lastDayText) {
                this.hudDay.text = txt;
                this.lastDayText = txt;
            }
        }
    }

    private buildDayText(d: number): string {
        const anchorDays = [355, 79, 172, 265];
        const anchorNames = ["DEC SOLSTICE", "MAR EQUINOX", "JUN SOLSTICE", "SEP EQUINOX"];

        let label = "WINTER QUARTER";
        if (d >= 79 && d < 172) label = "SPRING QUARTER";
        else if (d >= 172 && d < 265) label = "SUMMER QUARTER";
        else if (d >= 265 && d < 355) label = "AUTUMN QUARTER";

        for (let i = 0; i < anchorDays.length; i++) {
            let diff = Math.abs(d - anchorDays[i]);
            diff = Math.min(diff, 365 - diff);
            if (diff <= 4.0) {
                label = anchorNames[i];
                break;
            }
        }

        const daylight = OrbitDirector.daylightHours(d, this.tiltDeg, this.latitude);
        const dayStr = Math.round(d).toString().padStart(3, "0");
        return "DAY " + dayStr + "  ·  " + label + "\nSunlight at 40°N  ·  " + daylight.toFixed(1) + " h";
    }
}
