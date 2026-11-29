
/*
 * Eaglertron Shading Service
 * ESS 1.0.0
 * Developer: Nooblox
 * Single-file edition
 */

(function () {
    "use strict";

    const ESS = {
        name: "Eaglertron Shading Service",
        version: "1.0.0",
        enabled: true,
        preset: "vanilla",
        gl: null,
        canvas: null,
        program: null,

        presets: {
            vanilla: {
                brightness: 1.0,
                contrast: 1.0,
                saturation: 1.0
            },
            cinematic: {
                brightness: 1.05,
                contrast: 1.2,
                saturation: 1.15
            },
            realistic: {
                brightness: 1.1,
                contrast: 1.15,
                saturation: 1.3
            },
            night: {
                brightness: 0.65,
                contrast: 1.2,
                saturation: 0.8
            },
            sunset: {
                brightness: 1.1,
                contrast: 1.15,
                saturation: 1.4
            }
        },

        log(message) {
            console.log("[ESS] " + message);
        },

        chat(message) {
            if (typeof ModAPI !== "undefined" &&
                typeof ModAPI.displayToChat === "function") {
                ModAPI.displayToChat({
                    msg: "§b[ESS] §f" + message
                });
            } else {
                this.log(message);
            }
        },

        status() {
            this.chat(
                "ESS " + this.version +
                " | Enabled: " + this.enabled +
                " | Preset: " + this.preset
            );
        },

        setPreset(name) {
            if (!this.presets[name]) {
                this.chat("Preset desconhecido: " + name);
                return;
            }

            this.preset = name;
            this.chat("Preset selecionado: " + name);
        },

        createShader(type, source) {
            const gl = this.gl;
            const shader = gl.createShader(type);

            gl.shaderSource(shader, source);
            gl.compileShader(shader);

            if (!gl.getShaderParameter(
                shader, gl.COMPILE_STATUS
            )) {
                this.log(gl.getShaderInfoLog(shader));
                gl.deleteShader(shader);
                return null;
            }

            return shader;
        },

        initializeWebGL() {
            if (typeof document === "undefined") return;

            this.canvas = document.createElement("canvas");
            this.canvas.width = 320;
            this.canvas.height = 180;

            this.gl = this.canvas.getContext("webgl");

            if (!this.gl) {
                this.log("WebGL indisponível.");
                return false;
            }

            const vertex = `
                attribute vec2 position;
                varying vec2 uv;

                void main() {
                    uv = position * 0.5 + 0.5;
                    gl_Position = vec4(position, 0.0, 1.0);
                }
            `;

            const fragment = `
                precision mediump float;

                varying vec2 uv;
                uniform float brightness;
                uniform float contrast;
                uniform float saturation;

                void main() {
                    vec3 color = vec3(uv.x, uv.y, 0.5);

                    color *= brightness;
                    color = (color - 0.5) *
                        contrast + 0.5;

                    float gray = dot(
                        color,
                        vec3(0.299, 0.587, 0.114)
                    );

                    color = mix(
                        vec3(gray),
                        color,
                        saturation
                    );

                    gl_FragColor = vec4(color, 1.0);
                }
            `;

            const vs = this.createShader(
                this.gl.VERTEX_SHADER, vertex
            );

            const fs = this.createShader(
                this.gl.FRAGMENT_SHADER, fragment
            );

            if (!vs || !fs) return false;

            this.program = this.gl.createProgram();

            this.gl.attachShader(this.program, vs);
            this.gl.attachShader(this.program, fs);
            this.gl.linkProgram(this.program);

            if (!this.gl.getProgramParameter(
                this.program,
                this.gl.LINK_STATUS
            )) {
                this.log(
                    this.gl.getProgramInfoLog(this.program)
                );
                return false;
            }

            this.log("Shader GLSL compilado com sucesso.");
            return true;
        },

        renderTest() {
            if (!this.gl || !this.program || !this.enabled) {
                return;
            }

            const gl = this.gl;
            const p = this.presets[this.preset];

            gl.viewport(
                0, 0,
                this.canvas.width,
                this.canvas.height
            );

            gl.useProgram(this.program);

            const vertices = new Float32Array([
                -1, -1, 1, -1,
                -1, 1, 1, 1
            ]);

            const buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(
                gl.ARRAY_BUFFER,
                vertices,
                gl.STATIC_DRAW
            );

            const position = gl.getAttribLocation(
                this.program, "position"
            );

            gl.enableVertexAttribArray(position);
            gl.vertexAttribPointer(
                position, 2, gl.FLOAT, false, 0, 0
            );

            gl.uniform1f(
                gl.getUniformLocation(
                    this.program, "brightness"
                ), p.brightness
            );

            gl.uniform1f(
                gl.getUniformLocation(
                    this.program, "contrast"
                ), p.contrast
            );

            gl.uniform1f(
                gl.getUniformLocation(
                    this.program, "saturation"
                ), p.saturation
            );

            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.deleteBuffer(buffer);
        },

        help() {
            this.chat(
                "Comandos: .ess help, info, status, " +
                "enable, disable, vanilla, cinematic, " +
                "realistic, night, sunset, test"
            );
        },

        command(message) {
            const args = message.trim().toLowerCase().split(/\s+/);

            if (args[0] !== ".ess") return;

            switch (args[1]) {
                case "help":
                    this.help();
                    break;

                case "info":
                case "status":
                    this.status();
                    break;

                case "enable":
                    this.enabled = true;
                    this.chat("ESS ativado.");
                    break;

                case "disable":
                    this.enabled = false;
                    this.chat("ESS desativado.");
                    break;

                case "vanilla":
                case "cinematic":
                case "realistic":
                case "night":
                case "sunset":
                    this.enabled = true;
                    this.setPreset(args[1]);
                    break;

                case "test":
                    this.renderTest();
                    this.chat(
                        "Teste GLSL executado no canvas próprio. " +
                        "Não modifica a imagem do jogo."
                    );
                    break;

                default:
                    this.help();
            }
        },

        start() {
            this.log("Inicializando ESS...");

            this.initializeWebGL();

            if (typeof ModAPI !== "undefined") {
                ModAPI.addEventListener("update", () => {
                    // Núcleo pronto para integração.
                });

                ModAPI.addEventListener(
                    "sendchatmessage",
                    (event) => {
                        if (!event.message) return;

                        if (event.message.trim().toLowerCase()
                            .startsWith(".ess")) {
                            this.command(event.message);
                        }
                    }
                );

                this.chat(
                    "Eaglertron Shading Service " +
                    this.version + " carregado!"
                );
            } else {
                this.log(
                    "ModAPI não encontrado. " +
                    "Modo standalone."
                );
            }
        }
    };

    window.ESS = ESS;
    ESS.start();

})();
