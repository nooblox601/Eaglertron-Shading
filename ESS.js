
/*
 * Eaglertron Shading Service
 * ESS 1.2.0
 * Developer: Nooblox
 * Single File Edition
 */

(function () {
    "use strict";

    if (typeof window === "undefined") return;

    if (window.ESS) {
        console.warn("[ESS] Already loaded.");
        return;
    }

    const ESS = {
        version: "1.2.0",
        enabled: true,
        preset: "cinematic",

        settings: {
            bloom: true,
            vignette: true,
            colorGrading: true,
            brightness: 1.05,
            contrast: 1.2,
            saturation: 1.15
        },

        canvas: null,
        gl: null,
        program: null,
        animation: null,
        frame: 0,
        panel: null,

        vertexShader: `
            attribute vec2 position;
            varying vec2 uv;

            void main() {
                uv = position * 0.5 + 0.5;
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `,

        fragmentShader: `
            precision mediump float;

            varying vec2 uv;

            uniform float time;
            uniform float brightness;
            uniform float contrast;
            uniform float saturation;
            uniform float bloom;
            uniform float vignette;
            uniform float grading;

            void main() {
                vec2 p = uv - 0.5;

                vec3 color = vec3(
                    0.12 + uv.x * 0.65,
                    0.08 + uv.y * 0.55,
                    0.25 + sin(time * 0.5) * 0.05
                );

                // Bloom simulation
                float glow = exp(-dot(p, p) * 8.0);
                color += vec3(1.0, 0.65, 0.35)
                    * glow * bloom * 0.15;

                // Color grading
                if (grading > 0.5) {
                    color *= vec3(1.08, 1.0, 0.90);
                }

                color *= brightness;
                color = (color - 0.5) * contrast + 0.5;

                float gray = dot(
                    color,
                    vec3(0.299, 0.587, 0.114)
                );

                color = mix(
                    vec3(gray),
                    color,
                    saturation
                );

                // Vignette
                float vig = 1.0 -
                    dot(p, p) * 1.5 * vignette;

                color *= max(vig, 0.0);

                gl_FragColor = vec4(color, 1.0);
            }
        `,

        compile(type, source) {
            const shader = this.gl.createShader(type);
            this.gl.shaderSource(shader, source);
            this.gl.compileShader(shader);

            if (!this.gl.getShaderParameter(
                shader, this.gl.COMPILE_STATUS
            )) {
                const error = this.gl.getShaderInfoLog(shader);
                this.gl.deleteShader(shader);
                throw new Error(error);
            }

            return shader;
        },

        initializeRenderer() {
            this.canvas = document.createElement("canvas");
            this.canvas.width = 640;
            this.canvas.height = 360;

            this.gl = this.canvas.getContext("webgl", {
                alpha: false,
                antialias: true
            });

            if (!this.gl) {
                throw new Error("WebGL unavailable");
            }

            const vs = this.compile(
                this.gl.VERTEX_SHADER,
                this.vertexShader
            );

            const fs = this.compile(
                this.gl.FRAGMENT_SHADER,
                this.fragmentShader
            );

            this.program = this.gl.createProgram();
            this.gl.attachShader(this.program, vs);
            this.gl.attachShader(this.program, fs);
            this.gl.linkProgram(this.program);

            if (!this.gl.getProgramParameter(
                this.program, this.gl.LINK_STATUS
            )) {
                throw new Error(
                    this.gl.getProgramInfoLog(this.program)
                );
            }

            this.gl.useProgram(this.program);

            const vertices = new Float32Array([
                -1, -1,
                 1, -1,
                -1,  1,
                 1,  1
            ]);

            const buffer = this.gl.createBuffer();
            this.gl.bindBuffer(
                this.gl.ARRAY_BUFFER, buffer
            );

            this.gl.bufferData(
                this.gl.ARRAY_BUFFER,
                vertices,
                this.gl.STATIC_DRAW
            );

            const position = this.gl.getAttribLocation(
                this.program, "position"
            );

            this.gl.enableVertexAttribArray(position);
            this.gl.vertexAttribPointer(
                position, 2, this.gl.FLOAT, false, 0, 0
            );

            console.log("[ESS] GLSL initialized");
        },

        uniform(name, value) {
            const location = this.gl.getUniformLocation(
                this.program, name
            );

            if (location !== null) {
                this.gl.uniform1f(location, value);
            }
        },

        render() {
            if (!this.enabled || !this.gl) return;

            const gl = this.gl;
            const s = this.settings;

            gl.viewport(
                0, 0,
                this.canvas.width,
                this.canvas.height
            );

            gl.useProgram(this.program);

            this.uniform("time", this.frame / 60);
            this.uniform("brightness", s.brightness);
            this.uniform("contrast", s.contrast);
            this.uniform("saturation", s.saturation);
            this.uniform("bloom", s.bloom ? 1 : 0);
            this.uniform("vignette", s.vignette ? 1 : 0);
            this.uniform("grading", s.colorGrading ? 1 : 0);

            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

            this.frame++;
        },

        createPanel() {
            if (this.panel) return;

            const panel = document.createElement("div");

            panel.id = "ess-panel";

            panel.style.cssText = `
                position:fixed;
                top:50%;
                left:50%;
                transform:translate(-50%,-50%);
                width:340px;
                padding:18px;
                background:#111827;
                color:white;
                border:1px solid #38bdf8;
                border-radius:12px;
                font-family:Arial,sans-serif;
                z-index:2147483647;
                display:none;
                box-shadow:0 10px 40px #000a;
            `;

            panel.innerHTML = `
                <div style="display:flex;justify-content:space-between">
                    <b style="color:#38bdf8;font-size:19px">
                        ESS SETTINGS
                    </b>
                    <button id="ess-close">X</button>
                </div>

                <p style="color:#94a3b8">
                    Eaglertron Shading Service 1.2
                </p>

                <label>Shader Preset</label>
                <select id="ess-preset"
                    style="width:100%;padding:8px;margin:8px 0">
                    <option value="cinematic">Cinematic</option>
                    <option value="realistic">Realistic</option>
                    <option value="vanilla">Vanilla</option>
                    <option value="night">Night</option>
                    <option value="sunset">Sunset</option>
                </select>

                <hr style="border-color:#334155">

                <label>
                    <input type="checkbox" id="ess-bloom" checked>
                    Bloom
                </label><br>

                <label>
                    <input type="checkbox" id="ess-vignette" checked>
                    Vignette
                </label><br>

                <label>
                    <input type="checkbox" id="ess-grading" checked>
                    Color Grading
                </label>

                <hr style="border-color:#334155">

                <label>Brightness</label>
                <input type="range" id="ess-brightness"
                    min="0.5" max="2" step="0.05" value="1.05"
                    style="width:100%">

                <label>Contrast</label>
                <input type="range" id="ess-contrast"
                    min="0.5" max="2" step="0.05" value="1.2"
                    style="width:100%">

                <label>Saturation</label>
                <input type="range" id="ess-saturation"
                    min="0" max="2" step="0.05" value="1.15"
                    style="width:100%">

                <button id="ess-toggle"
                    style="width:100%;padding:10px;margin-top:12px;
                    background:#0284c7;color:white;border:0;
                    border-radius:6px">
                    Disable ESS
                </button>
            `;

            document.body.appendChild(panel);
            this.panel = panel;

            const $ = id => panel.querySelector("#ess-" + id);

            $("close").onclick = () => this.togglePanel();

            $("preset").onchange = event => {
                this.applyPreset(event.target.value);
            };

            $("bloom").onchange = event => {
                this.settings.bloom = event.target.checked;
            };

            $("vignette").onchange = event => {
                this.settings.vignette = event.target.checked;
            };

            $("grading").onchange = event => {
                this.settings.colorGrading = event.target.checked;
            };

            $("brightness").oninput = event => {
                this.settings.brightness = Number(event.target.value);
            };

            $("contrast").oninput = event => {
                this.settings.contrast = Number(event.target.value);
            };

            $("saturation").oninput = event => {
                this.settings.saturation = Number(event.target.value);
            };

            $("toggle").onclick = () => {
                this.enabled = !this.enabled;

                $("toggle").textContent =
                    this.enabled ? "Disable ESS" : "Enable ESS";
            };
        },

        applyPreset(name) {
            const presets = {
                cinematic: [1.05, 1.2, 1.15],
                realistic: [1.1, 1.15, 1.3],
                vanilla: [1, 1, 1],
                night: [0.65, 1.2, 0.8],
                sunset: [1.1, 1.15, 1.4]
            };

            const values = presets[name];
            if (!values) return;

            this.settings.brightness = values[0];
            this.settings.contrast = values[1];
            this.settings.saturation = values[2];

            const $ = id =>
                this.panel.querySelector("#ess-" + id);

            $("brightness").value = values[0];
            $("contrast").value = values[1];
            $("saturation").value = values[2];
        },

        togglePanel() {
            if (!this.panel) return;

            this.panel.style.display =
                this.panel.style.display === "none"
                    ? "block"
                    : "none";
        },

        start() {
            try {
                this.initializeRenderer();

                this.canvas.style.cssText = `
                    position:fixed;
                    right:15px;
                    bottom:15px;
                    width:320px;
                    height:180px;
                    border:2px solid #38bdf8;
                    z-index:999998;
                `;

                document.body.appendChild(this.canvas);

                this.createPanel();

                const loop = () => {
                    this.render();
                    this.animation = requestAnimationFrame(loop);
                };

                loop();

                document.addEventListener("keydown", event => {
                    if (event.key === "F8") {
                        this.togglePanel();
                    }
                });

                if (typeof ModAPI !== "undefined") {
                    ModAPI.displayToChat({
                        msg: "[ESS] Version 1.2 loaded! Press F8 for settings."
                    });
                }

                console.log("[ESS] Ready!");
            } catch (error) {
                console.error("[ESS] Initialization failed:", error);
            }
        }
    };

    window.ESS = ESS;
    ESS.start();

})();
