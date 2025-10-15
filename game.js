import {
  vertexShaderSource,
  fragmentShaderSource,
  createShader,
  createProgram,
} from "./shaders.js";
import { carpmaSesi, golSesi } from "./audio.js";
import {
  sahaCiz,
  oyuncuCiz,
  topCiz,
  topIziniCiz,
  golEfektiCiz,
  guclendirmeCiz,
  durdurulduMesajiCiz,
  skorGuncelle,
} from "./ui.js";
import { m3 } from "./m3.js";

const ZORLUK_AYARLARI = Object.freeze({
  kolay: { tepki: 0.04, hiz: 4, hataPayi: 20 },
  orta: { tepki: 0.08, hiz: 6, hataPayi: 10 },
  zor: { tepki: 0.12, hiz: 7, hataPayi: 5 },
});

// Export eklendi – ui.js import'u için zorunlu
export const KAZANAN_SKOR = 5;

// Değişkenler (exported for ui.js)
export let canvas, gl, fallbackCtx;
export let program,
  positionBuffer,
  colorBuffer,
  positionLocation,
  colorLocation,
  matrixLocation;
export let isWebGL = true;

export let oyuncu1 = {
  x: 20,
  y: 0,
  genislik: 15,
  yukseklik: 100,
  hiz: 6,
  yukariTus: false,
  asagiTus: false,
  renk: "blue",
  orijinalYukseklik: 100,
  guclendirmeBitisZamani: 0,
};
export let oyuncu2 = {
  x: 0,
  y: 0,
  genislik: 15,
  yukseklik: 100,
  hiz: 6,
  yukariTus: false,
  asagiTus: false,
  renk: "red",
  orijinalYukseklik: 100,
  guclendirmeBitisZamani: 0,
};
export let gameTop = {
  x: 0,
  y: 0,
  yaricap: 10,
  hizX: 4,
  hizY: 4,
  baslangicHiz: 4,
  maxHiz: 12,
};
export let topIzleri = [];
export let IZ_UZUNLUGU = 12;
export let skor1 = 0;
export let skor2 = 0;
export let golEfektiBaslangic = 0;
let lastFrameTime = 0;
export let fps = 0;
export let hedefFps = 60;
export let fpsMinDeltaMs = 0;
export let tema = "classic";
export let guclendirmeler = [];
let sonrakiGuclendirmeZamani = 0;
let sonCarpmaSesiZamani = 0;
const CARPMA_SESI_COOLDOWN = 50;
let kontrollerEklendi = false;
export let oyunDurum = "menu";
export let oyunModu = "ai";
export let aiZorluk = "orta";

const GUCLEDIRME_TURLERI = Object.freeze({
  RAKET_BUYUTME: { tip: "raketBuyutme", renk: "#00FFFF", sure: 5000 },
  TOP_HIZLANDIRMA: { tip: "topHizlandirma", renk: "#FFA500", sure: 7000 },
  TOP_YAVASLATMA: { tip: "topYavaslatma", renk: "#808080", sure: 3000 },
});

const renkCache = {
  sahRenkleri: {
    classic: [0.176, 0.314, 0.086, 1],
    night: [0.043, 0.102, 0.169, 1],
    neon: [0, 0.102, 0, 1],
  },
  cizgiRenk: { classic: [1, 1, 1, 0.5], neon: [0, 1, 0.875, 0.7] },
  oyuncuRenkleri: {
    classic: { blue: [0, 0, 1, 1], red: [1, 0, 0, 1] },
    night: { blue: [0.29, 0.64, 1, 1], red: [1, 0.478, 0.478, 1] },
    neon: { blue: [0, 0.85, 1, 1], red: [1, 0.231, 0.851, 1] },
  },
  topRenk: { classic: [1, 1, 1, 1], neon: [0.702, 1, 0, 1] },
  merkezRenk: { classic: [1, 1, 1, 1], neon: [0, 1, 0.8, 1] },
};

export const initGame = () => {
  canvas = document.getElementById("oyunAlani");
  if (!canvas) return;

  gl = canvas.getContext("webgl2");
  if (!gl) {
    console.warn("WebGL2 desteklenmiyor, 2D fallback kullanılıyor");
    fallbackCtx = canvas.getContext("2d");
    isWebGL = false;
  } else {
    isWebGL = true;
    initWebGL();
  }

  // iOS gesture fix for audio
  canvas.addEventListener(
    "touchstart",
    () => {
      if (audioCtx) audioCtx.resume(); // Resume if suspended
    },
    { once: true }
  );

  oyunuBaslat();
};

const initWebGL = () => {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragmentShader = createShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderSource
  );
  program = createProgram(gl, vertexShader, fragmentShader);

  if (!program) return;

  gl.useProgram(program);
  positionLocation = gl.getAttribLocation(program, "a_position");
  colorLocation = gl.getAttribLocation(program, "a_color");
  matrixLocation = gl.getUniformLocation(program, "u_matrix");

  positionBuffer = gl.createBuffer();
  colorBuffer = gl.createBuffer();

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 1);
};

const drawQuad = (x, y, width, height, color) => {
  if (!gl || !program) return;

  const positions = new Float32Array([
    x,
    y,
    x + width,
    y,
    x,
    y + height,
    x,
    y + height,
    x + width,
    y,
    x + width,
    y + height,
  ]);

  const colors = new Float32Array(color.flatMap((c) => Array(6).fill(c)));

  const matrix = m3.projection(gl.canvas.width, gl.canvas.height);

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(colorLocation);
  gl.vertexAttribPointer(colorLocation, 4, gl.FLOAT, false, 0, 0);

  gl.uniformMatrix3fv(matrixLocation, false, matrix);

  gl.drawArrays(gl.TRIANGLES, 0, 6);
};

// Player movement
const oyuncuHareket = (oyuncu) => {
  if (oyuncu.yukariTus && oyuncu.y > 0) oyuncu.y -= oyuncu.hiz;
  if (oyuncu.asagiTus && oyuncu.y < canvas.height - oyuncu.yukseklik)
    oyuncu.y += oyuncu.hiz;
};

// AI Movement (PID-like)
const yapayZekaHareket = () => {
  const zorluk = ZORLUK_AYARLARI[aiZorluk];
  const hedefY = gameTop.y - oyuncu2.yukseklik / 2;
  const hata = hedefY - oyuncu2.y;
  const hareket = hata * zorluk.tepkı + (Math.random() - 0.5) * zorluk.hataPayi;
  oyuncu2.y += Math.max(-zorluk.hiz, Math.min(zorluk.hiz, hareket));
  oyuncu2.y = Math.max(
    0,
    Math.min(canvas.height - oyuncu2.yukseklik, oyuncu2.y)
  );
};

// Ball movement and collision
export const topHareket = () => {
  if (!canvas || oyunDurum !== "oynaniyor") return;

  gameTop.x += gameTop.hizX;
  gameTop.y += gameTop.hizY;

  // Wall collision
  if (
    gameTop.y - gameTop.yaricap < 0 ||
    gameTop.y + gameTop.yaricap > canvas.height
  ) {
    gameTop.hizY = -gameTop.hizY;
    carpmaSesi();
  }

  // Paddle collision
  const paddleHit = (p) => {
    if (
      gameTop.x - gameTop.yaricap < p.x + p.genislik &&
      gameTop.x + gameTop.yaricap > p.x &&
      gameTop.y < p.y + p.yukseklik &&
      gameTop.y > p.y - gameTop.yaricap
    ) {
      gameTop.hizX = -gameTop.hizX;
      gameTop.hizY += (gameTop.y - (p.y + p.yukseklik / 2)) * 0.3;
      gameTop.hizX = Math.max(
        -gameTop.maxHiz,
        Math.min(gameTop.maxHiz, gameTop.hizX * 1.05)
      );
      gameTop.hizY = Math.max(
        -gameTop.maxHiz,
        Math.min(gameTop.maxHiz, gameTop.hizY)
      );
      carpmaSesi();
      return true;
    }
    return false;
  };

  if (paddleHit(oyuncu1) || paddleHit(oyuncu2)) {
    topIzleri.push({ x: gameTop.x, y: gameTop.y });
    if (topIzleri.length > IZ_UZUNLUGU) topIzleri.shift();
  }

  // Goal
  if (gameTop.x < 0) {
    skor2++;
    golSesi();
    golEfektiBaslangic = Date.now();
    topSifirla();
  }
  if (gameTop.x > canvas.width) {
    skor1++;
    golSesi();
    golEfektiBaslangic = Date.now();
    topSifirla();
  }

  skorGuncelle();
};

// Reset ball
export const topSifirla = () => {
  gameTop.x = canvas.width / 2;
  gameTop.y = canvas.height / 2;
  gameTop.hizX = (Math.random() > 0.5 ? 1 : -1) * gameTop.baslangicHiz;
  gameTop.hizY = (Math.random() - 0.5) * gameTop.baslangicHiz * 1.2;
};

// Power-up management
export const guclendirmeYonet = () => {
  const now = Date.now();
  if (now > sonrakiGuclendirmeZamani) {
    const guvenliAlanX = 100,
      guvenliAlanY = 100;
    const secilenTur =
      Object.values(GUCLEDIRME_TURLERI)[
        Math.floor(Math.random() * Object.keys(GUCLEDIRME_TURLERI).length)
      ];
    guclendirmeler.push({
      x: guvenliAlanX + Math.random() * (canvas.width - guvenliAlanX * 2),
      y: guvenliAlanY + Math.random() * (canvas.height - guvenliAlanY * 2),
      yaricap: 25,
      belirmeZamani: now,
      ...secilenTur,
    });
    sonrakiGuclendirmeZamani = now + 8000 + Math.random() * 8000;
  }
};

export const guclendirmeCarpismaKontrol = () => {
  let i = guclendirmeler.length;
  while (i--) {
    const g = guclendirmeler[i];
    const oyuncular = [oyuncu1, oyuncu2];

    for (const oyuncu of oyuncular) {
      if (
        g.x + g.yaricap > oyuncu.x &&
        g.x - g.yaricap < oyuncu.x + oyuncu.genislik &&
        g.y + g.yaricap > oyuncu.y &&
        g.y - g.yaricap < oyuncu.y + oyuncu.yukseklik
      ) {
        etkiyiUygula(oyuncu, g);
        guclendirmeler.splice(i, 1);
        return;
      }
    }
  }
};

export const guclendirmeEtkiKontrol = () => {
  const now = Date.now();
  [oyuncu1, oyuncu2].forEach((oyuncu) => {
    if (
      oyuncu.guclendirmeBitisZamani > 0 &&
      now > oyuncu.guclendirmeBitisZamani
    ) {
      oyuncu.yukseklik = oyuncu.orijinalYukseklik;
      oyuncu.guclendirmeBitisZamani = 0;
    }
  });
};

const etkiyiUygula = (oyuncu, guclendirme) => {
  const now = Date.now();
  switch (guclendirme.tip) {
    case "raketBuyutme":
      oyuncu.yukseklik = oyuncu.orijinalYukseklik * 1.5;
      oyuncu.guclendirmeBitisZamani = now + guclendirme.sure;
      break;
    case "topHizlandirma":
      gameTop.hizX *= 1.4;
      gameTop.hizY *= 1.4;
      break;
    case "topYavaslatma":
      gameTop.hizX *= 0.5;
      gameTop.hizY *= 0.5;
      setTimeout(() => {
        gameTop.hizX *= 2;
        gameTop.hizY *= 2;
      }, guclendirme.sure);
      break;
  }
};

// Fixed timestep
let accumulator = 0;
const fixedDeltaTime = 1000 / 60;

export const oyunuDongusu = (timestamp) => {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const frameDelta = timestamp - lastFrameTime;
  lastFrameTime = timestamp;

  accumulator += frameDelta;
  while (accumulator >= fixedDeltaTime) {
    if (oyunDurum === "oynaniyor") {
      guclendirmeYonet();
      guclendirmeCarpismaKontrol();
      guclendirmeEtkiKontrol();

      oyuncuHareket(oyuncu1);
      if (oyunModu === "ai") yapayZekaHareket();
      else oyuncuHareket(oyuncu2);

      topHareket();
    }
    accumulator -= fixedDeltaTime;
  }

  // Render
  if (!canvas) {
    canvas = document.getElementById("oyunAlani");
    if (!canvas) {
      requestAnimationFrame(oyunuDongusu);
      return;
    }
  }

  if (isWebGL) {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // WebGL calls (sahaCiz equivalent – for now fallback to 2D)
  } else {
    fallbackCtx.clearRect(0, 0, canvas.width, canvas.height);
    sahaCiz(fallbackCtx, canvas, tema);
    guclendirmeCiz(fallbackCtx);
    oyuncuCiz(fallbackCtx, oyuncu1, tema);
    oyuncuCiz(fallbackCtx, oyuncu2, tema);
    topIziniCiz(fallbackCtx);
    topCiz(fallbackCtx, tema);
    golEfektiCiz(fallbackCtx);
  }

  // FPS
  fps = Math.round(1000 / frameDelta);
  if (fps < 40 && IZ_UZUNLUGU > 4)
    IZ_UZUNLUGU = Math.max(4, IZ_UZUNLUGU - 1); // Clamp min 4
  else if (fps > 58 && IZ_UZUNLUGU < 20) IZ_UZUNLUGU++;

  if (oyunDurum === "durduruldu") {
    durdurulduMesajiCiz(fallbackCtx, canvas);
  }

  requestAnimationFrame(oyunuDongusu);
};

export const oyunuBaslat = () => {
  if (!canvas) return;

  canvas.width = 800;
  canvas.height = 400;
  oyuncu1.y = canvas.height / 2 - oyuncu1.yukseklik / 2;
  oyuncu2.x = canvas.width - 35;
  oyuncu2.y = canvas.height / 2 - oyuncu2.yukseklik / 2;

  topSifirla();

  oyunDurum = "oynaniyor";

  if (!kontrollerEklendi) {
    klavyeKontrolEkle();
    kontrollerEklendi = true;
  }

  sonrakiGuclendirmeZamani = Date.now() + 5000 + Math.random() * 10000;

  skor1 = 0;
  skor2 = 0;
  skorGuncelle();

  topIzleri = [];
  guclendirmeler = [];

  const panel = document.getElementById("ayarPanel");
  if (panel) panel.style.display = "none"; // Oyun başladığında kapat

  oyunuDongusu(performance.now());
};

// Reset game
export const oyunuSifirla = () => {
  skor1 = 0;
  skor2 = 0;
  skorGuncelle();
  topSifirla();

  oyuncu1.y = canvas.height / 2 - oyuncu1.yukseklik / 2;
  oyuncu2.y = canvas.height / 2 - oyuncu2.yukseklik / 2;
  oyuncu1.yukseklik = oyuncu1.orijinalYukseklik;
  oyuncu2.yukseklik = oyuncu2.orijinalYukseklik;

  oyunDurum = "oynaniyor";
  guclendirmeler = [];
  topIzleri = [];

  const oyunMesajiDiv = document.getElementById("oyunMesaji");
  if (oyunMesajiDiv) {
    oyunMesajiDiv.style.display = "none";
    oyunMesajiDiv.classList.remove("oyun-bitti-animasyon");
  }
};

// Keyboard controls
export const klavyeKontrolEkle = () => {
  const keyDown = (e) => {
    switch (e.key.toLowerCase()) {
      case "w":
        oyuncu1.yukariTus = true;
        break;
      case "s":
        oyuncu1.asagiTus = true;
        break;
      case "arrowup":
        oyuncu2.yukariTus = true;
        break;
      case "arrowdown":
        oyuncu2.asagiTus = true;
        break;
      case "p":
        oyunDurum = oyunDurum === "oynaniyor" ? "durduruldu" : "oynaniyor";
        break;
      case "r":
        oyunuSifirla();
        break;
      case "m":
        anaMenuyeDon();
        break;
      case " ":
        if (oyunDurum === "bitti") oyunuSifirla();
        break;
    }
  };

  const keyUp = (e) => {
    switch (e.key.toLowerCase()) {
      case "w":
        oyuncu1.yukariTus = false;
        break;
      case "s":
        oyuncu1.asagiTus = false;
        break;
      case "arrowup":
        oyuncu2.yukariTus = false;
        break;
      case "arrowdown":
        oyuncu2.asagiTus = false;
        break;
    }
  };

  document.addEventListener("keydown", keyDown);
  document.addEventListener("keyup", keyUp);
};

export const oyunBitti = (mesaj) => {
  const event = new CustomEvent("oyunBitti", { detail: { mesaj } });
  document.dispatchEvent(event);
};

// Ana menüye dön – Export eklendi (ui.js çağrısı için)
export const anaMenuyeDon = () => {
  oyunDurum = "menu";

  [
    "skorTablo",
    "oyunAlani",
    "kontrolBilgi",
    "oyunMesaji",
    "ayarlarButon",
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  const anaMenu = document.getElementById("anaMenu");
  if (anaMenu) {
    anaMenu.style.display = "block";
    anaMenu.classList.remove("fade-out");
  }

  document.getElementById("vsPlayerButon").style.display = "block";
  document.getElementById("zorlukSecimi").classList.add("hidden");

  skor1 = 0;
  skor2 = 0;
  guclendirmeler = [];
  topIzleri = [];
};
