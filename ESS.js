
(function () {
    "use strict";

    if (window.ESS) return;

    const ESS = {
        version: "1.3",
        enabled: true,
        panel: null,
        canvas: null,
        gl: null,
        program: null,
        settings: {
            brightness: 1.05,
            contrast: 1.15,
            saturation: 1.2,
            vignette: 0.35,
            bloom: 0.25
        }
    };

    window.ESS = ESS;

    const vertexShader = `
        attribute vec2 position;
        varying vec2 uv;

        void main() {
            uv = position * 0.5 + 0.5;
            gl_Position = vec4(position, 0.0, 1.0);
        }
    `;

    const fragmentShader = `
        precision mediump float;

        varying vec2 uv;

        uniform float brightness;
        uniform float contrast;
        uniform float saturation;
        uniform float vignette;
        uniform float time;

        void main() {
            vec2 p = uv;

            vec3 color = vec3(
                0.35 + 0.15 * sin(time + p.x * 4.0),
                0.45 + 0.15 * sin(time + p.y * 3.0),
                0.65 + 0.15 * cos(time + p.x * 2.0)
            );

            float gray = dot(
                color,
                vec3(0.299, 0.587, 0.114)
            );

            color = mix(
                vec3(gray),
                color,
                saturation
            );

            color = (color - 0.5) * contrast + 0.5;
            color *= brightness;

            float distanceFromCenter =
                distance(p, vec2(0.5));

            color *= 1.0 -
                distanceFromCenter * vignette;

            gl_FragColor = vec4(color, 1.0);
        }
    `;

    function createShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error(gl.getShaderInfoLog(shader));
            return null;
        }

        return shader;
    }

    function initialize() {
        const canvas = document.createElement("canvas");

        canvas.width = 480;
        canvas.height = 270;

        canvas.style.cssText = `
            position:fixed;
            right:15px;
            bottom:15px;
            width:360px;
            height:202px;
            z-index:99998;
            border:2px solid #2585ff;
            border-radius:8px;
            display:none;
        `;

        document.body.appendChild(canvas);

        const gl = canvas.getContext("webgl");

        if (!gl) {
            console.error("ESS: WebGL indisponível");
            return;
        }

        const vs = createShader(
            gl,
            gl.VERTEX_SHADER,
            vertexShader
        );

        const fs = createShader(
            gl,
            gl.FRAGMENT_SHADER,
            fragmentShader
        );

        if (!vs || !fs) return;

        const program = gl.createProgram();

        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (!gl.getProgramParameter(
            program,
            gl.LINK_STATUS
        )) {
            console.error(gl.getProgramInfoLog(program));
            return;
        }

        gl.useProgram(program);

        const vertices = new Float32Array([
            -1, -1,
             1, -1,
            -1,  1,
             1,  1
        ]);

        const buffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            vertices,
            gl.STATIC_DRAW
        );

        const position = gl.getAttribLocation(
            program,
            "position"
        );

        gl.enableVertexAttribArray(position);

        gl.vertexAttribPointer(
            position,
            2,
            gl.FLOAT,
            false,
            0,
            0
        );

        ESS.canvas = canvas;
        ESS.gl = gl;
        ESS.program = program;

        createPanel();
        render();
    }

    function createPanel() {
        const panel = document.createElement("div");

        panel.style.cssText = `
            position:fixed;
            top:50%;
            left:50%;
            transform:translate(-50%,-50%);
            width:300px;
            padding:18px;
            background:#111827;
            color:white;
            border:1px solid #2585ff;
            border-radius:12px;
            z-index:99999;
            font-family:Arial,sans-serif;
            display:none;
        `;

        panel.innerHTML = `
            <h2 style="color:#55a5ff">
                ESS 1.3
            </h2>

            <p>Eaglertron Shading Service</p>

            <button id="ess-cinematic">Cinematic</button>
            <button id="ess-realistic">Realistic</button>
            <button id="ess-vanilla">Vanilla</button>
            <button id="ess-night">Night</button>

            <hr>

            <label>Brightness</label>
            <input id="ess-brightness"
                type="range" min="0.5" max="2"
                step="0.05" value="1.05">

            <label>Contrast</label>
            <input id="ess-contrast"
                type="range" min="0.5" max="2"
                step="0.05" value="1.15">

            <label>Saturation</label>
            <input id="ess-saturation"
                type="range" min="0" max="2"
                step="0.05" value="1.2">

            <label>Vignette</label>
            <input id="ess-vignette"
                type="range" min="0" max="1"
                step="0.05" value="0.35">

            <p style="font-size:11px;color:#aaa">
                F8: abrir/fechar painel
            </p>
        `;

        document.body.appendChild(panel);
        ESS.panel = panel;

        function bindSlider(id, setting) {
            panel.querySelector("#" + id)
                .addEventListener("input", function () {
                    ESS.settings[setting] =
                        Number(this.value);
                });
        }

        bindSlider("ess-brightness", "brightness");
        bindSlider("ess-contrast", "contrast");
        bindSlider("ess-saturation", "saturation");
        bindSlider("ess-vignette", "vignette");

        function preset(values) {
            Object.assign(ESS.settings, values);

            for (const key of Object.keys(values)) {
                const element = panel.querySelector(
                    "#ess-" + key
                );

                if (element) {
                    element.value = values[key];
                }
            }
        }

        panel.querySelector("#ess-cinematic").onclick =
            () => preset({
                brightness: 1.05,
                contrast: 1.3,
                saturation: 1.2,
                vignette: 0.4
            });

        panel.querySelector("#ess-realistic").onclick =
            () => preset({
                brightness: 1.1,
                contrast: 1.1,
                saturation: 1.05,
                vignette: 0.15
            });

        panel.querySelector("#ess-vanilla").onclick =
            () => preset({
                brightness: 1,
                contrast: 1,
                saturation: 1,
                vignette: 0
            });

        panel.querySelector("#ess-night").onclick =
            () => preset({
                brightness: 0.8,
                contrast: 1.4,
                saturation: 0.8,
                vignette: 0.55
            });
    }

    function render() {
        if (!ESS.gl || !ESS.program) return;

        const gl = ESS.gl;
        const settings = ESS.settings;

        gl.useProgram(ESS.program);

        function uniform(name, value) {
            const location = gl.getUniformLocation(
                ESS.program,
                name
            );

            gl.uniform1f(location, value);
        }

        uniform("brightness", settings.brightness);
        uniform("contrast", settings.contrast);
        uniform("saturation", settings.saturation);
        uniform("vignette", settings.vignette);
        uniform("time", performance.now() / 1000);

        gl.viewport(
            0,
            0,
            ESS.canvas.width,
            ESS.canvas.height
        );

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        requestAnimationFrame(render);
    }

    document.addEventListener("keydown", function (event) {
        if (event.key === "F8") {
            event.preventDefault();

            const visible =
                ESS.panel.style.display === "none";

            ESS.panel.style.display =
                visible ? "block" : "none";

            ESS.canvas.style.display =
                visible ? "block" : "none";
        }
    });

    if (typeof ModAPI !== "undefined") {
        ModAPI.displayToChat({
            msg: "ESS 1.3 carregado! Pressione F8."
        });
    }

    initialize();
})();
