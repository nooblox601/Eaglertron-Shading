
(function () {
    "use strict";

    if (typeof ModAPI === "undefined") {
        console.error("[ESS] ModAPI not found");
        return;
    }

    const ESS = {
        version: "1.1.0",
        enabled: true,
        gl: null,
        canvas: null,
        program: null,
        frame: 0,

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

            void main() {
                vec2 center = uv - 0.5;

                float vignette =
                    1.0 - dot(center, center) * 0.8;

                vec3 color = vec3(
                    uv.x,
                    uv.y,
                    0.5 + sin(time) * 0.1
                );

                color *= vignette;

                // Color grading
                color = pow(color, vec3(0.85));

                // Contrast
                color = (color - 0.5) * 1.2 + 0.5;

                gl_FragColor = vec4(color, 1.0);
            }
        `,

        compile(type, source) {
            const gl = this.gl;
            const shader = gl.createShader(type);

            gl.shaderSource(shader, source);
            gl.compileShader(shader);

            if (!gl.getShaderParameter(
                shader, gl.COMPILE_STATUS
            )) {
                throw new Error(
                    gl.getShaderInfoLog(shader)
                );
            }

            return shader;
        },

        initialize() {
            this.canvas = document.createElement("canvas");
            this.canvas.width = 640;
            this.canvas.height = 360;

            this.gl = this.canvas.getContext("webgl");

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
                this.program,
                this.gl.LINK_STATUS
            )) {
                throw new Error(
                    this.gl.getProgramInfoLog(this.program)
                );
            }

            this.gl.useProgram(this.program);

            const buffer = this.gl.createBuffer();

            this.gl.bindBuffer(
                this.gl.ARRAY_BUFFER, buffer
            );

            this.gl.bufferData(
                this.gl.ARRAY_BUFFER,
                new Float32Array([
                    -1, -1,
                     1, -1,
                    -1,  1,
                     1,  1
                ]),
                this.gl.STATIC_DRAW
            );

            const position = this.gl.getAttribLocation(
                this.program, "position"
            );

            this.gl.enableVertexAttribArray(position);

            this.gl.vertexAttribPointer(
                position, 2, this.gl.FLOAT,
                false, 0, 0
            );

            console.log("[ESS] GLSL compiled!");
        },

        render() {
            if (!this.enabled || !this.gl) return;

            const gl = this.gl;

            gl.viewport(
                0, 0,
                this.canvas.width,
                this.canvas.height
            );

            gl.useProgram(this.program);

            gl.uniform1f(
                gl.getUniformLocation(
                    this.program, "time"
                ),
                this.frame / 60
            );

            gl.drawArrays(
                gl.TRIANGLE_STRIP, 0, 4
            );

            this.frame++;
        },

        start() {
            try {
                this.initialize();

                // Demo canvas, separate from Minecraft.
                this.canvas.style.cssText =
                    "position:fixed;right:15px;bottom:15px;" +
                    "width:320px;height:180px;" +
                    "z-index:999999;border:2px solid #55caff;";

                document.body.appendChild(this.canvas);

                ModAPI.addEventListener("update", () => {
                    this.render();
                });

                ModAPI.displayToChat({
                    msg: "[ESS] GLSL Engine " +
                         this.version + " loaded!"
                });

            } catch (error) {
                console.error("[ESS] GLSL Error:", error);
            }
        }
    };

    window.ESS = ESS;
    ESS.start();

})();
