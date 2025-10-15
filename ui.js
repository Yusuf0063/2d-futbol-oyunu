import {
  oyunDurum,
  oyunModu,
  aiZorluk,
  skor1,
  skor2,
  tema,
  skorGuncelle as updateSkor,
  oyunBitti,
  oyunuSifirla,
  anaMenuyeDon, // Imported from game.js – No redeclaration!
  oyunuBaslat,
  klavyeKontrolEkle,
  IZ_UZUNLUGU,
  hedefFps,
  fpsMinDeltaMs,
  guclendirmeler,
  topIzleri,
  gameTop,
  KAZANAN_SKOR,
  canvas,
  oyuncu1,
  oyuncu2,
  golEfektiBaslangic,
} from "./game.js";
import { carpmaSesi, golSesi } from "./audio.js";

const renkCache = {
  sahRenkleri: { classic: "#2d5016", night: "#0b1a2b", neon: "#001a00" },
  cizgiRenk: {
    classic: "rgba(255, 255, 255, 0.5)",
    neon: "rgba(0, 255, 140, 0.7)",
  },
  oyuncuRenkleri: {
    classic: { blue: "blue", red: "red" },
    night: { blue: "#4aa3ff", red: "#ff7a7a" },
    neon: { blue: "#00d9ff", red: "#ff3bd9" },
  },
  topRenk: { classic: "white", neon: "#b3ff00" },
  merkezRenk: { classic: "white", neon: "#00ffcc" },
};

export const initUI = () => {
  const vsAiButon = document.getElementById("vsAiButon");
  const vsPlayerButon = document.getElementById("vsPlayerButon");
  const zorlukSecimDiv = document.getElementById("zorlukSecimi");
  const zorlukButonlari = document.querySelectorAll(".zorluk-buton");

  if (vsAiButon) {
    vsAiButon.addEventListener("click", () => {
      oyunModu = "ai";
      if (vsPlayerButon) vsPlayerButon.style.display = "none";
      if (zorlukSecimDiv) zorlukSecimDiv.classList.remove("hidden");
    });
  }

  if (zorlukButonlari?.length) {
    zorlukButonlari.forEach((buton) => {
      buton.addEventListener("click", () => {
        aiZorluk = buton.dataset.zorluk || aiZorluk;
        oyunuBaslat();
      });
    });
  }

  if (vsPlayerButon) {
    vsPlayerButon.addEventListener("click", () => {
      oyunModu = "2p";
      oyunuBaslat();
    });
  }

  // Touch support for mobile (player 1)
  const canvasEl = document.getElementById("oyunAlani");
  if (canvasEl) {
    canvasEl.addEventListener(
      "touchmove",
      (e) => {
        e.preventDefault();
        if (oyunDurum !== "oynaniyor") return;
        const touch = e.touches[0];
        const rect = canvasEl.getBoundingClientRect();
        const y =
          (touch.clientY - rect.top) * (canvasEl.height / rect.height) - 50;
        oyuncu1.y = Math.max(
          0,
          Math.min(canvasEl.height - oyuncu1.yukseklik, y)
        );
      },
      { passive: false }
    );
  }
};

export const sahaCiz = (ctx, canvas, tema) => {
  if (!ctx || !canvas) return;
  ctx.fillStyle = renkCache.sahRenkleri[tema] || renkCache.sahRenkleri.classic;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cizgiRengi = renkCache.cizgiRenk[tema === "neon" ? "neon" : "classic"];

  ctx.strokeStyle = cizgiRengi;
  ctx.lineWidth = 3;
  ctx.setLineDash([15, 10]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 60, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = renkCache.merkezRenk[tema === "neon" ? "neon" : "classic"];
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
};

export const oyuncuCiz = (ctx, oyuncu, tema) => {
  if (!ctx || !oyuncu) return;
  const renkler =
    renkCache.oyuncuRenkleri[tema] || renkCache.oyuncuRenkleri.classic;
  ctx.fillStyle = renkler[oyuncu.renk] || oyuncu.renk;
  ctx.fillRect(oyuncu.x, oyuncu.y, oyuncu.genislik, oyuncu.yukseklik);
};

export const topIziniCiz = (ctx) => {
  if (!ctx || !topIzleri) return;
  for (let i = 0; i < topIzleri.length; i++) {
    const iz = topIzleri[i];
    const saydamlik = i / topIzleri.length;

    ctx.beginPath();
    ctx.arc(iz.x, iz.y, gameTop.yaricap * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${saydamlik * 0.35})`;
    ctx.fill();
  }
};

export const topCiz = (ctx, tema) => {
  if (!ctx || !gameTop) return;
  ctx.fillStyle = renkCache.topRenk[tema === "neon" ? "neon" : "classic"];
  ctx.beginPath();
  ctx.arc(gameTop.x, gameTop.y, gameTop.yaricap, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.beginPath();
  ctx.arc(gameTop.x - 3, gameTop.y - 3, 4, 0, Math.PI * 2);
  ctx.fill();
};

export const golEfektiCiz = (ctx) => {
  if (!ctx) return;
  if (Date.now() - golEfektiBaslangic < 120) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
};

export const guclendirmeCiz = (ctx) => {
  if (!ctx || !guclendirmeler) return;
  const now = Date.now();

  for (let g of guclendirmeler) {
    const yanipSonme = Math.floor(now / 250) % 2 === 0;
    ctx.globalAlpha = yanipSonme ? 1.0 : 0.5;

    const pulseMiktari = Math.sin(now * 0.005) * 5;
    const guncelYaricap = g.yaricap + pulseMiktari;

    const gradient = ctx.createRadialGradient(
      g.x,
      g.y,
      guncelYaricap * 0.3,
      g.x,
      g.y,
      guncelYaricap
    );
    gradient.addColorStop(0, g.renk);
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(g.x, g.y, guncelYaricap, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1.0;
  }
};

export const durdurulduMesajiCiz = (ctx, canvas) => {
  if (!ctx || !canvas) return;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "white";
  ctx.font = "bold 50px Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    "Oyun Durduruldu (P ile Devam)",
    canvas.width / 2,
    canvas.height / 2
  );
  ctx.textAlign = "left";
};

const geriSayimBaslat = (callback) => {
  const geriSayim = document.getElementById("geriSayim");
  if (!geriSayim) return callback();

  let sayi = 3;
  geriSayim.textContent = sayi;
  geriSayim.classList.remove("hidden");

  const interval = setInterval(() => {
    geriSayim.classList.add("show");
    setTimeout(() => geriSayim.classList.remove("show"), 450);

    sayi--;

    if (sayi === 0) {
      clearInterval(interval);
      setTimeout(() => {
        geriSayim.textContent = "Başla!";
        geriSayim.classList.add("show");
        setTimeout(() => {
          geriSayim.classList.remove("show");
          setTimeout(() => {
            geriSayim.classList.add("hidden");
            callback();
          }, 300);
        }, 700);
      }, 300);
    } else {
      setTimeout(() => (geriSayim.textContent = sayi), 500);
    }
  }, 1000);
};

export const skorGuncelle = () => {
  const skor1El = document.getElementById("skor1");
  const skor2El = document.getElementById("skor2");
  if (skor1El) skor1El.textContent = skor1;
  if (skor2El) skor2El.textContent = skor2;

  if (skor1 >= KAZANAN_SKOR) {
    oyunBitti("🎉 Oyuncu 1 Kazandı! 🎉");
  } else if (skor2 >= KAZANAN_SKOR) {
    const mesaj =
      oyunModu === "ai"
        ? "🎉 Yapay Zeka Kazandı! 🎉"
        : "🎉 Oyuncu 2 Kazandı! 🎉";
    oyunBitti(mesaj);
  }
};

// anaMenuyeDon redeclaration removed – Use imported from game.js

export const arayuzuHazirlaVeOyunuBaslat = () => {
  const anaMenu = document.getElementById("anaMenu");
  if (anaMenu) {
    anaMenu.classList.add("fade-out");
    setTimeout(() => (anaMenu.style.display = "none"), 500);
  }

  const skorTablo = document.getElementById("skorTablo");
  const oyunAlani = document.getElementById("oyunAlani");
  const kontrolBilgi = document.getElementById("kontrolBilgi");
  const ayarlarButon = document.getElementById("ayarlarButon");

  if (skorTablo) skorTablo.style.display = "flex";
  if (oyunAlani) {
    oyunAlani.style.display = "block";
    const dpr = window.devicePixelRatio || 1;
    oyunAlani.width = 800 * dpr;
    oyunAlani.height = 400 * dpr;
    const ctx = oyunAlani.getContext("2d");
    if (ctx) ctx.scale(dpr, dpr);
  }
  if (kontrolBilgi) kontrolBilgi.style.display = "block";
  if (ayarlarButon) ayarlarButon.style.display = "block";

  const oyuncu2Isim = document.querySelector(
    "#skorTablo .oyuncu-skor:last-child .oyuncu-isim"
  );
  const kontrolOyuncu2 = document.getElementById("kontrolOyuncu2");

  if (oyuncu2Isim)
    oyuncu2Isim.textContent =
      oyunModu === "ai" ? "Yapay Zeka" : "Oyuncu 2 (↑/↓)";
  if (kontrolOyuncu2)
    kontrolOyuncu2.style.display = oyunModu === "ai" ? "none" : "inline-block";

  geriSayimBaslat(oyunuBaslat);
};

// Game over event listener
document.addEventListener("oyunBitti", (e) => {
  const mesaj = e.detail.mesaj;
  const oyunMesajiDiv = document.getElementById("oyunMesaji");
  const kazananMesajiSpan = document.getElementById("kazananMesaji");
  const yenidenBaslatSpan = document.getElementById("yenidenBaslatMesaji");

  if (kazananMesajiSpan) kazananMesajiSpan.textContent = mesaj;
  if (yenidenBaslatSpan)
    yenidenBaslatSpan.textContent =
      "(Yeniden başlamak için SPACE tuşuna basın)";

  if (oyunMesajiDiv) {
    oyunMesajiDiv.style.display = "block";
    oyunMesajiDiv.classList.add("oyun-bitti-animasyon");
  }

  try {
    const canvasEl = document.getElementById("oyunAlani");
    if (canvasEl) {
      const ctx = canvasEl.getContext("2d");
      sahaCiz(ctx, canvasEl, tema);
      oyuncuCiz(ctx, oyuncu1, tema);
      oyuncuCiz(ctx, oyuncu2, tema);
      topCiz(ctx, tema);
    }
  } catch (err) {
    console.warn("Oyun bitti render hatası:", err);
  }
});
