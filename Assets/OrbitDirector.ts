@component
export class OrbitDirector extends BaseScriptComponent {
    private objects: Record<string, SceneObject> = {};
    private earthAnchor!: SceneObject;
    private moon!: SceneObject;
    private markers: SceneObject[] = [];
    private hudDay!: Text;
    private hudHint!: Text;

    private day = 79.0;
    private playing = true;
    private moonAngle = 0.65;
    private markerScales: number[] = [0.95, 0.95, 0.95, 0.95];
    private lastDayText = "";
    private lastHintText = "";

    onAwake(): void {
        const root = this.sceneObject.getParent();
        if (root) {
            this.collect(root);
        }

        this.earthAnchor = this.objects["EarthAnchor"];
        this.moon = this.objects["Moon"];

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

        const markerNames = ["MarkerDec", "MarkerMar", "MarkerJun", "MarkerSep"];
        for (let i = 0; i < markerNames.length; i++) {
            const m = this.objects[markerNames[i]];
            if (m) this.markers.push(m);
        }

        this.bindInput();
        this.refreshHint();
        this.updateOrbit(0);

        this.createEvent("UpdateEvent").bind((event: UpdateEvent) => {
            this.updateOrbit(event.getDeltaTime());
        });
        print("OrbitLab ready: " + Object.keys(this.objects).length + " objects");
    }

    private collect(obj: SceneObject): void {
        this.objects[obj.name] = obj;
        const n = obj.getChildrenCount();
        for (let i = 0; i < n; i++) {
            this.collect(obj.getChild(i));
        }
    }

    private bindInput(): void {
        try {
            const interaction = this.sceneObject.createComponent("Component.InteractionComponent");
            interaction.onTap.add((_event: TapEventArgs) => {
                this.advanceMonth();
            });
        } catch (e) {
            print("OrbitLab tap init note: " + e);
        }

        try {
            const gm: any = require("LensStudio:GestureModule");
            const hand = gm.HandType || { Left: 0, Right: 1 };
            const onPinch = (): void => { this.advanceMonth(); };
            const onPalm = (): void => { this.togglePlay(); };
            gm.getPinchDownEvent(hand.Left).add(onPinch);
            gm.getPinchDownEvent(hand.Right).add(onPinch);
            gm.getPalmTapDownEvent(hand.Left).add(onPalm);
            gm.getPalmTapDownEvent(hand.Right).add(onPalm);
        } catch (e) {
            print("OrbitLab gesture init note: " + e);
        }
    }

    private advanceMonth(): void {
        this.day += 30.44;
        this.updateOrbit(0);
    }

    private togglePlay(): void {
        this.playing = !this.playing;
        this.refreshHint();
    }

    private refreshHint(): void {
        const txt = this.playing
            ? "PINCH  +1 MONTH\nPALM TAP  PAUSE"
            : "PINCH  +1 MONTH\nPALM TAP  RESUME";
        if (txt !== this.lastHintText && this.hudHint) {
            this.hudHint.text = txt;
            this.lastHintText = txt;
        }
    }

    private updateOrbit(dt: number): void {
        if (this.playing) {
            this.day += dt * 10.0;
            this.moonAngle += dt * 0.95;
        }

        const d = ((this.day - 1) % 365 + 365) % 365 + 1;
        const yearAngle = (90 + ((d - 79) / 365) * 360) * Math.PI / 180;
        const R = 15.0;
        const cx = Math.cos(yearAngle);
        const sx = Math.sin(yearAngle);
        const orbitY = 0.407;
        const orbitZ = 0.914;

        if (this.earthAnchor) {
            this.earthAnchor.getTransform().setLocalPosition(
                new vec3(R * cx, R * sx * orbitY, R * sx * orbitZ)
            );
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
            const k = dt <= 0 ? 1 : Math.min(1, dt * 6);
            this.markerScales[i] += (target - this.markerScales[i]) * k;
            const s = this.markerScales[i];
            this.markers[i].getTransform().setLocalScale(new vec3(s, s, s));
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

        const daylight = 12.01 + 2.9 * Math.sin((2 * Math.PI * (d - 80)) / 365);
        const dayStr = Math.round(d).toString().padStart(3, "0");
        return "DAY " + dayStr + "  ·  " + label + "\nSunlight at 40°N  ·  " + daylight.toFixed(1) + " h";
    }
}
