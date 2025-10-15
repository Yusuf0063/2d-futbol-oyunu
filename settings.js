import {
  IZ_UZUNLUGU,
  hedefFps,
  fpsMinDeltaMs,
  tema,
  sesAcik,
  skorGuncelle as updateSkor,
} from "./ui.js";

let ayarlar = { sesAcik: true, izUzunlugu: 12, hedefFps: 60, tema: "classic" };
let bindingAttempted = false;

export const initSettings = () => {
  const panel = document.getElementById("ayarPanel");
  if (panel) {
    panel.style.display = "none";
  }

  window.addEventListener("load", () => {
    ayarlariYukle();
    bindSettingsWithPolling();
    setTimeout(() => {
      if (panel) {
        panel.style.display = "flex";
        console.log(
          "Ayarlar paneli otomatik açıldı – Varsayılan klasik tema yüklendi"
        );
      }
    }, 500);
  });
};

const bindSettingsWithPolling = () => {
  if (bindingAttempted) return;
  bindingAttempted = true;

  const pollInterval = setInterval(() => {
    const btn = document.getElementById("ayarlarButon");
    const panel = document.getElementById("ayarPanel");
    const kaydet = document.getElementById("ayarKaydet");
    const kapat = document.getElementById("ayarKapat");

    if (btn && panel && kaydet && kapat) {
      clearInterval(pollInterval);
      console.log("Elementler bulundu – Binding tamamlandı");

      document.addEventListener("click", (e) => {
        if (e.target.id === "ayarlarButon") {
          console.log("Manuel ayar butonu tıklandı");
          panel.style.display =
            panel.style.display === "none" ? "flex" : "none";
        } else if (e.target.id === "ayarKapat") {
          console.log("Kapat tıklandı");
          panel.style.display = "none";
        } else if (e.target.id === "ayarKaydet") {
          console.log("Kaydet tıklandı – Direkt kaydet");
          ayarlariKaydet();
        }
      });

      btn.style.display = "block";

      console.log("Ayar UI bağlandı – Sağ alt buton hazır");
    } else {
      console.log("Polling devam – Elementler bekleniyor...");
    }

    setTimeout(() => clearInterval(pollInterval), 5000);
  }, 100);
};

export const ayarlariYukle = () => {
  try {
    const varsayilan = {
      sesAcik: true,
      izUzunlugu: 12,
      hedefFps: 60,
      tema: "classic",
    };
    const kayitStr = localStorage.getItem("oyunAyarlari");
    const kayit = kayitStr ? JSON.parse(kayitStr) : {};
    ayarlar = { ...varsayilan, ...kayit };

    tema = "classic"; // Force klasik varsayılan
    ayarlar.tema = "classic";

    sesAcik = !!ayarlar.sesAcik;
    IZ_UZUNLUGU = Math.max(0, Math.min(50, Number(ayarlar.izUzunlugu) || 12));
    hedefFps = Math.max(0, Math.min(120, Number(ayarlar.hedefFps) || 60));
    fpsMinDeltaMs = hedefFps > 0 ? Math.floor(1000 / hedefFps) : 0;

    setTimeout(() => {
      const elements = {
        sesAcik: document.getElementById("sesAcik"),
        izUzunlugu: document.getElementById("izUzunlugu"),
        hedefFps: document.getElementById("hedefFps"),
        temaSec: document.getElementById("temaSec"),
      };

      if (elements.sesAcik) elements.sesAcik.checked = sesAcik;
      if (elements.izUzunlugu) elements.izUzunlugu.value = IZ_UZUNLUGU;
      if (elements.hedefFps) elements.hedefFps.value = hedefFps;
      if (elements.temaSec) elements.temaSec.value = tema;

      console.log("Ayarlar yüklendi (Klasik varsayılan):", ayarlar);
    }, 50);
  } catch (e) {
    console.warn("Ayarlar yüklenemedi:", e);
  }
};

export const ayarlariKaydet = () => {
  console.log("Kaydet işlemi başlatıldı");
  try {
    setTimeout(() => {
      const elements = {
        sesAcik: document.getElementById("sesAcik"),
        izUzunlugu: document.getElementById("izUzunlugu"),
        hedefFps: document.getElementById("hedefFps"),
        temaSec: document.getElementById("temaSec"),
      };

      if (
        !elements.sesAcik ||
        !elements.izUzunlugu ||
        !elements.hedefFps ||
        !elements.temaSec
      ) {
        console.error("Elementler yok:", elements);
        alert("Elementler hazır değil – Yeniden deneyin.");
        return;
      }

      const yeniAyarlar = {
        sesAcik: elements.sesAcik.checked,
        izUzunlugu: Number(elements.izUzunlugu.value),
        hedefFps: Number(elements.hedefFps.value),
        tema: elements.temaSec.value,
      };

      localStorage.setItem("oyunAyarlari", JSON.stringify(yeniAyarlar));
      ayarlar = yeniAyarlar;

      sesAcik = yeniAyarlar.sesAcik;
      IZ_UZUNLUGU = Math.max(0, Math.min(50, yeniAyarlar.izUzunlugu));
      hedefFps = Math.max(0, Math.min(120, yeniAyarlar.hedefFps));
      fpsMinDeltaMs = hedefFps > 0 ? Math.floor(1000 / hedefFps) : 0;
      tema = ["classic", "night", "neon"].includes(yeniAyarlar.tema)
        ? yeniAyarlar.tema
        : "classic";

      updateSkor();

      console.log("Kaydedildi:", yeniAyarlar);
      alert("Ayarlar kaydedildi! Panel kapatılıyor.");
      document.getElementById("ayarPanel").style.display = "none";
    }, 10);
  } catch (e) {
    console.error("Kaydet hata:", e);
    alert(`Hata: ${e.message}`);
  }
};
