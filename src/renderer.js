(() => {
  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      const touchDevice = navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;
      this.pixelRatioLimit = touchDevice ? 1.5 : 2;
      this.gl = canvas.getContext("webgl", {
        antialias: true,
        alpha: false,
        powerPreference: "low-power"
      });
      if (!this.gl) throw new Error("Este navegador no pudo iniciar WebGL.");

      const gl = this.gl;
      const vertexShader = `
        attribute vec3 aPosition;
        attribute vec3 aNormal;
        uniform mat4 uModel;
        uniform mat4 uViewProjection;
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(mat3(uModel) * aNormal);
          gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
        }
      `;
      const fragmentShader = `
        precision mediump float;
        uniform vec3 uColor;
        varying vec3 vNormal;
        void main() {
          vec3 lightDirection = normalize(vec3(-0.4, 0.85, 0.55));
          float light = 0.48 + 0.52 * max(dot(normalize(vNormal), lightDirection), 0.0);
          gl_FragColor = vec4(uColor * light, 1.0);
        }
      `;
      this.program = this.createProgram(vertexShader, fragmentShader);
      this.positionLocation = gl.getAttribLocation(this.program, "aPosition");
      this.normalLocation = gl.getAttribLocation(this.program, "aNormal");
      this.modelLocation = gl.getUniformLocation(this.program, "uModel");
      this.viewProjectionLocation = gl.getUniformLocation(this.program, "uViewProjection");
      this.colorLocation = gl.getUniformLocation(this.program, "uColor");
      this.cube = this.createMesh(makeCube());
      this.sphere = this.createMesh(makeSphere(18, 24));
      this.viewProjection = identity();
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
    }

    createProgram(vertexSource, fragmentSource) {
      const gl = this.gl;
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          const error = gl.getShaderInfoLog(shader);
          gl.deleteShader(shader);
          throw new Error(`No se pudo compilar el sombreado 3D: ${error}`);
        }
        return shader;
      };

      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(`No se pudo enlazar el renderizador 3D: ${error}`);
      }
      return program;
    }

    createMesh(vertices) {
      const gl = this.gl;
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
      return { buffer, count: vertices.length / 6 };
    }

    begin(player, aiming = false, fieldOfView = Math.PI / 2.5) {
      const gl = this.gl;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelRatioLimit);
      const displayWidth = Math.max(1, Math.floor(this.canvas.clientWidth * pixelRatio));
      const displayHeight = Math.max(1, Math.floor(this.canvas.clientHeight * pixelRatio));
      if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
        this.canvas.width = displayWidth;
        this.canvas.height = displayHeight;
      }
      gl.viewport(0, 0, displayWidth, displayHeight);
      gl.clearColor(.32, .5, .57, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.program);

      const eye = [player.x, player.eyeY, player.z];
      const pitchCos = Math.cos(player.pitch);
      const forward = [
        Math.sin(player.yaw) * pitchCos,
        Math.sin(player.pitch),
        -Math.cos(player.yaw) * pitchCos
      ];
      const target = [eye[0] + forward[0], eye[1] + forward[1], eye[2] + forward[2]];
      const projection = perspective(aiming ? Math.PI / 3.6 : fieldOfView, displayWidth / displayHeight, .1, 100);
      const view = lookAt(eye, target, [0, 1, 0]);
      this.viewProjection = multiply(projection, view);
      gl.uniformMatrix4fv(this.viewProjectionLocation, false, this.viewProjection);
    }

    drawCube(x, y, z, sx, sy, sz, color, rotation = 0) {
      this.draw(this.cube, x, y, z, sx, sy, sz, color, rotation);
    }

    drawSphere(x, y, z, sx, sy, sz, color, rotation = 0) {
      this.draw(this.sphere, x, y, z, sx, sy, sz, color, rotation);
    }

    draw(mesh, x, y, z, sx, sy, sz, color, rotation) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.enableVertexAttribArray(this.positionLocation);
      gl.enableVertexAttribArray(this.normalLocation);
      gl.vertexAttribPointer(this.positionLocation, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(this.normalLocation, 3, gl.FLOAT, false, 24, 12);
      const translation = translate(x, y, z);
      const turn = rotateY(rotation);
      const scaling = scale(sx, sy, sz);
      const model = multiply(translation, multiply(turn, scaling));
      gl.uniformMatrix4fv(this.modelLocation, false, model);
      gl.uniform3f(this.colorLocation, color[0], color[1], color[2]);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
  }

  function makeCube() {
    const data = [];
    const faces = [
      [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]],
      [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]],
      [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0]],
      [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0]],
      [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0]],
      [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0]]
    ];
    for (const [a, b, c, d, normal] of faces) {
      for (const point of [a, b, c, a, c, d]) data.push(...point, ...normal);
    }
    return data;
  }

  function makeSphere(latitudeSegments, longitudeSegments) {
    const data = [];
    const point = (latitude, longitude) => {
      const theta = latitude * Math.PI / latitudeSegments;
      const phi = longitude * Math.PI * 2 / longitudeSegments;
      const x = Math.sin(theta) * Math.cos(phi);
      const y = Math.cos(theta);
      const z = Math.sin(theta) * Math.sin(phi);
      return [x, y, z];
    };
    for (let lat = 0; lat < latitudeSegments; lat++) {
      for (let lon = 0; lon < longitudeSegments; lon++) {
        const a = point(lat, lon);
        const b = point(lat + 1, lon);
        const c = point(lat + 1, lon + 1);
        const d = point(lat, lon + 1);
        for (const vertex of [a, b, c, a, c, d]) data.push(...vertex, ...vertex);
      }
    }
    return data;
  }

  function identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function translate(x, y, z) {
    const matrix = identity();
    matrix[12] = x;
    matrix[13] = y;
    matrix[14] = z;
    return matrix;
  }

  function scale(x, y, z) {
    const matrix = identity();
    matrix[0] = x;
    matrix[5] = y;
    matrix[10] = z;
    return matrix;
  }

  function rotateY(angle) {
    const matrix = identity();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    matrix[0] = c;
    matrix[2] = -s;
    matrix[8] = s;
    matrix[10] = c;
    return matrix;
  }

  function multiply(a, b) {
    const result = new Float32Array(16);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 4; row++) {
        result[column * 4 + row] =
          a[row] * b[column * 4] +
          a[4 + row] * b[column * 4 + 1] +
          a[8 + row] * b[column * 4 + 2] +
          a[12 + row] * b[column * 4 + 3];
      }
    }
    return result;
  }

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const range = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * range, -1,
      0, 0, 2 * far * near * range, 0
    ]);
  }

  function lookAt(eye, target, up) {
    const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const x = normalize(cross(up, z));
    const y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
    ]);
  }

  function normalize(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return vector.map(value => value / length);
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  window.GameRenderer = GameRenderer;
})();
