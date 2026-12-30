@component
export class OrbitDirector extends BaseScriptComponent {
    private objects: Record<string, SceneObject> = {};
    private earthAnchor!: SceneObject;
    private moon!: SceneObject;
    private markers: SceneObject[] = [];
    private hudDay!: Text;
    private hudHint!: Text;
    private hudSubtitle!: Text;

    private day = 79.0;
    private playing = true;
    private moonAngle = 0.65;
    private markerScales: number[] = [0.95, 0.95, 0.95, 0.95];
    private lastDayText = "";
    private lastHintText = "";
    private lastSubtitleText = "";

    private elapsed = 0;
    private quizActive = false;
    private feedbackActive = false;
    private quizIndex = 0;
    private quizScore = 0;
    private feedbackCorrect = false;
    private feedbackUntil = 0;
    private summaryUntil = 0;

    private readonly quizDays = [172, 265, 355];
    private readonly quizCorrect = [0, 0, 1];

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
        const hudSubtitleObj = this.objects["HudSubtitle"];
        if (hudSubtitleObj) {
            const comp = hudSubtitleObj.getComponent("Component.Text");
            if (comp) this.hudSubtitle = comp;
        }

        const markerNames = ["MarkerDec", "MarkerMar", "MarkerJun", "MarkerSep"];
        for (let i = 0; i < markerNames.length; i++) {
            const m = this.objects[markerNames[i]];
            if (m) this.markers.push(m);
        }

        this.bindInput();
        this.refreshHint();
        this.updateOrbit(0);
        this.updateLessonText(79);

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
            const tapEvent = this.createEvent("TapEvent");
            tapEvent.bind((event: TapEvent) => {
                const pos = event.getTapPosition();
                if (this.feedbackActive) {
                    this.finishFeedback();
                    return;
                }
                if (this.quizActive) {
                    this.answerQuiz(pos.x < 0.5 ? 0 : 1);
                    return;
                }
                this.advanceMonth();
            });
        } catch (e) {
            print("OrbitLab tap init note: " + e);
        }

        try {
            const gm: any = require("LensStudio:GestureModule");
            const hand = gm.HandType || { Left: 0, Right: 1 };
            const onLeftPinch = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.quizActive) { this.answerQuiz(0); return; }
                this.advanceMonth();
            };
            const onRightPinch = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.quizActive) { this.answerQuiz(1); return; }
                this.advanceMonth();
            };
            const onPalm = (): void => {
                if (this.feedbackActive) { this.finishFeedback(); return; }
                if (this.quizActive) { return; }
                this.togglePlay();
            };
            gm.getPinchDownEvent(hand.Left).add(onLeftPinch);
            gm.getPinchDownEvent(hand.Right).add(onRightPinch);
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

    private maybeStartQuiz(d: number): void {
        if (this.quizIndex >= this.quizDays.length) return;
        const target = this.quizDays[this.quizIndex];
        if (d >= target && d <= target + 45) {
            this.quizActive = true;
            this.feedbackActive = false;
            this.playing = false;
            this.showQuiz();
            this.refreshHint();
            print("OrbitLab quiz " + (this.quizIndex + 1) + " start at day " + Math.round(d));
        }
    }

    private showQuiz(): void {
        const prompts = [
            "QUIZ 1/3  ·  JUNE SOLSTICE\nWhy 14.9 h at 40°N?\nTAP LEFT = A  ·  RIGHT = B",
            "QUIZ 2/3  ·  SEP EQUINOX\nWhat happens at 40°N today?\nTAP LEFT = A  ·  RIGHT = B",
            "QUIZ 3/3  ·  DEC SOLSTICE\nWhy only 9.1 h at 40°N?\nTAP LEFT = A  ·  RIGHT = B"
        ];
        const options = [
            "A  North Pole tilts toward Sun\nB  Earth is closer to Sun",
            "A  Day and night are equal\nB  Sun is overhead at 40°N",
            "A  North Pole tilts toward Sun\nB  North Pole tilts away"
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
                "CORRECT  ·  " + this.quizScore + "/3\nTilt away -> short, oblique light",
                "NOT QUITE  ·  " + this.quizScore + "/3\nDecember: North Pole tilts away"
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
            this.summaryUntil = this.elapsed + 8.0;
            this.setSubtitle("LESSON COMPLETE  ·  " + this.quizScore + "/3\nTilt, not distance, drives seasons.");
            print("OrbitLab lesson complete score " + this.quizScore);
        }
        this.playing = true;
        this.refreshHint();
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
        if (this.quizActive) {
            this.showQuiz();
            return;
        }
        if (this.feedbackActive) {
            this.setHint("TAP OR PINCH TO CONTINUE");
            return;
        }
        const txt = this.playing
            ? "PINCH  +1 MONTH\nPALM TAP  PAUSE"
            : "PINCH  +1 MONTH\nPALM TAP  RESUME";
        this.setHint(txt);
    }

    private updateLessonText(d: number): void {
        if (this.elapsed < this.summaryUntil) {
            this.setSubtitle("LESSON COMPLETE  ·  " + this.quizScore + "/3\nTilt, not distance, drives seasons.");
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

        if (this.playing && !this.quizActive && !this.feedbackActive) {
            this.maybeStartQuiz(d);
        }
        if (!this.quizActive && !this.feedbackActive) {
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

        const daylight = 12.01 + 2.9 * Math.sin((2 * Math.PI * (d - 80)) / 365);
        const dayStr = Math.round(d).toString().padStart(3, "0");
        return "DAY " + dayStr + "  ·  " + label + "\nSunlight at 40°N  ·  " + daylight.toFixed(1) + " h";
    }
}
