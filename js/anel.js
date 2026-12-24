// Anel de luz: uma fita torcida feita de dezenas de milhares de pontos.
// Tudo é calculado na placa de vídeo; o JavaScript só manda tempo, mouse e tema.
function criarAnel(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const VERTICE = `
precision highp float;
attribute vec3 p; // posição ao longo do anel, posição na largura da fita, sorteio
uniform float tempo, dpr, claro;
uniform vec2 tela, raio, giro, mouse;
varying vec4 cor;
void main() {
  float lado = p.y * 2.0 - 1.0;
  float a = 6.2831853 * (p.x + tempo * 0.006 * (0.6 + 0.8 * p.y));
  float torce = a * 1.5 + tempo * 0.16 + 0.5 * sin(a * 2.0 - tempo * 0.21);
  float largura = 0.27 + 0.13 * sin(a * 2.0 + tempo * 0.23) + 0.05 * sin(a * 5.0 - tempo * 0.31);
  float escala = min(1.0, 0.18 + raio.x * 0.75);
  largura *= escala;
  float onda = 0.035 * sin(a * 6.0 + lado * 4.0 + tempo * 0.5);
  float poeira = escala * pow(p.z, 14.0) * 0.55 * sin(p.x * 913.0 + p.y * 371.0);
  float fora = lado * largura * cos(torce) + onda + poeira;
  vec3 q = vec3(cos(a) * (raio.x + fora), sin(a) * (raio.y + fora), lado * largura * sin(torce) + onda + poeira);
  float cx = cos(giro.x), sx = sin(giro.x), cy = cos(giro.y), sy = sin(giro.y);
  q.xz = vec2(q.x * cy + q.z * sy, -q.x * sy + q.z * cy);
  q.yz = vec2(q.y * cx - q.z * sx, q.y * sx + q.z * cx);
  float k = 3.4 / (3.4 - q.z);
  vec2 v = q.xy * k, d = v - mouse;
  v += normalize(d + 0.0001) * 0.13 * exp(-dot(d, d) * 16.0);
  float brilho = pow(abs(sin(torce + 0.6 * lado + a * 0.5)), 3.0);
  float perto = smoothstep(-0.7, 0.7, q.z);
  vec3 noite = mix(mix(vec3(0.03, 0.30, 0.20), vec3(0.22, 0.82, 0.57), brilho), vec3(0.93, 1.0, 0.97), pow(brilho, 3.0) * perto);
  vec3 dia = mix(mix(vec3(0.20, 0.66, 0.47), vec3(0.02, 0.42, 0.26), brilho), vec3(0.01, 0.11, 0.07), pow(brilho, 3.0) * perto);
  cor = vec4(mix(noite, dia, claro), (0.30 + 0.60 * brilho) * (0.45 + 0.55 * perto) + 0.12 * claro);
  gl_Position = vec4(v.x * tela.y / tela.x, v.y, 0.0, 1.0);
  gl_PointSize = dpr * k * (1.15 + 0.75 * brilho + 1.6 * step(0.992, p.z));
}`;
  const PONTO = `
precision highp float;
uniform float claro;
varying vec4 cor;
void main() {
  float r = length(gl_PointCoord - 0.5), a = cor.a * smoothstep(0.5, 0.28, r);
  gl_FragColor = vec4(cor.rgb * a, a * claro); // no escuro a luz soma; no claro ela cobre
}`;
  const montar = (tipo, fonte) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, montar(gl.VERTEX_SHADER, VERTICE));
  gl.attachShader(prog, montar(gl.FRAGMENT_SHADER, PONTO));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const FIOS = 96, POR_FIO = 900, TOTAL = FIOS * POR_FIO, dados = new Float32Array(TOTAL * 3);
  for (let i = 0; i < TOTAL; i++) {
    const fio = i % FIOS;
    dados.set([Math.random(), (fio + 0.5) / FIOS, Math.random()], i * 3);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 0, 0);
  const u = {};
  ['tempo', 'dpr', 'claro', 'tela', 'raio', 'giro', 'mouse'].forEach((n) => { u[n] = gl.getUniformLocation(prog, n); });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return ({ tempo, giroX, giroY, mouseX, mouseY, claro, qualidade }) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, qualidade < 1 ? 1.25 : 2);
    if (!w || !h) return;
    const W = Math.round(w * d), H = Math.round(h * d), prop = w / h;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.tempo, tempo);
    gl.uniform1f(u.dpr, d * Math.max(0.85, Math.min(1.25, h / 800)));
    gl.uniform1f(u.claro, claro ? 1 : 0);
    gl.uniform2f(u.tela, w, h);
    gl.uniform2f(u.raio, Math.min(1.12, prop * (prop < 0.8 ? 0.8 : 0.76)), prop < 0.8 ? 0.56 : 0.66);
    gl.uniform2f(u.giro, giroX, giroY);
    gl.uniform2f(u.mouse, mouseX * prop, mouseY);
    gl.drawArrays(gl.POINTS, 0, Math.round(TOTAL * (w < 700 ? 0.6 : 1) * qualidade));
  };
}
