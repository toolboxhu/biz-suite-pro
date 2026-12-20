// Connected Google Apps Script Web App endpoint (v3)
const API_ENDPOINT = window.BIZSUITE_PROXY_URL || "https://script.google.com/macros/s/AKfycbyJcabM3YiQlitzYLM5XDDeorp6KgB87q6tRU1EFV2MlpE286GoLtrLXhZpTAJA8KNe/exec";
const ADMIN_UPI = "mobileandmoreshop@ibl";

// Register Service Worker for Android "Install App"
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  showInstallBanner();
});

function showInstallBanner() {
  if (document.getElementById("pwaInstallBar")) return;
  const bar = document.createElement("div");
  bar.id = "pwaInstallBar";
  bar.style.cssText = "position:fixed;bottom:76px;left:12px;right:12px;background:#00E676;border:3px solid #000;box-shadow:5px 5px 0 #000;padding:12px 14px;z-index:9998;display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:12px;font-family:'Space Mono',monospace;";
  bar.innerHTML = `
    <div style="font-size:12px;font-weight:700;line-height:1.3;">
      📲 Install <b>BizSuite Pro</b><br><span style="font-size:10px;">Android App-er moto use korun!</span>
    </div>
    <div style="display:flex;gap:6px;flex-shrink:0;">
      <button id="pwaInstallBtn" style="background:#000;color:#FFEB3B;border:none;padding:8px 12px;font-weight:700;font-size:12px;border-radius:8px;cursor:pointer;">INSTALL</button>
      <button onclick="this.closest('#pwaInstallBar').remove()" style="background:#fff;color:#000;border:2px solid #000;padding:6px 9px;font-weight:700;font-size:12px;border-radius:8px;cursor:pointer;">✕</button>
    </div>`;
  document.body.appendChild(bar);
  document.getElementById("pwaInstallBtn").onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      bar.remove();
    } else {
      alert("Chrome menu (⋮) theke 'Add to Home screen' / 'Install app' tap korun.");
    }
  };
}

function triggerManualInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => { deferredPrompt = null; });
  } else {
    alert("Android-e install korte: Browser menu (⋮) -> 'Install app' ba 'Add to Home screen' tap korun.");
  }
}

function getSessionUser() {
  const raw = sessionStorage.getItem("biz_user");
  return raw ? JSON.parse(raw) : null;
}

function requireAuth() {
  const u = getSessionUser();
  if (!u) { window.location.href = "index.html"; return null; }
  return u;
}

async function apiCall(payload) {
  const res = await fetch(API_ENDPOINT, {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return await res.json();
}

// Donate Popup: Shown repeatedly to all non-admin, non-PRO users
function initDonatePopup() {
  const user = getSessionUser();
  if (!user || user.role === "SUPER_ADMIN" || user.subStatus === "PRO") return;

  const showPopup = () => {
    if (document.getElementById("donateBrutalModal")) return;
    const modal = document.createElement("div");
    modal.id = "donateBrutalModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";
    modal.innerHTML = `
      <div style="background:#FFEB3B;border:4px solid #000;box-shadow:8px 8px 0 #000;padding:22px;max-width:400px;width:100%;font-family:'Space Mono',monospace;text-align:center;border-radius:16px;">
        <h2 style="font-size:19px;font-weight:900;margin:0 0 8px;">⚡ SUPPORT ADMIN & GO PRO</h2>
        <p style="font-size:12px;font-weight:700;margin:0 0 14px;line-height:1.4;">
          Free user-ra din-e 2 ta bill banate parben. Unlimited bill & popup bondho korte Admin ke donate / subscribe korun!
        </p>
        <div style="background:#fff;border:3px solid #000;padding:10px;font-weight:900;font-size:14px;margin-bottom:14px;user-select:all;border-radius:8px;">
          UPI: ${ADMIN_UPI}
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <a href="upi://pay?pa=${ADMIN_UPI}&pn=BizSuiteAdmin&cu=INR" style="background:#00E676;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:12px 14px;font-weight:900;color:#000;text-decoration:none;flex:1;border-radius:10px;">PAY NOW</a>
          <button onclick="document.getElementById('donateBrutalModal').remove()" style="background:#fff;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:12px 14px;font-weight:900;cursor:pointer;border-radius:10px;">CLOSE</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  };

  setTimeout(showPopup, 15000);
  setInterval(showPopup, 90000);
}

// Android App-style Top Bar + Fixed Bottom Navigation Bar
function renderBrutalNav(active) {
  const u = getSessionUser();
  if (!u) return "";
  const badge = u.role === "SUPER_ADMIN" ? "ADMIN" : (u.subStatus === "PRO" ? "PRO" : `FREE ${u.billsToday || 0}/2`);
  return `
  <style>
    body { padding-bottom: 74px !important; }
    .app-topbar { position:sticky; top:0; z-index:900; background:#fff; border-bottom:3px solid #000; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; font-family:'Space Mono',monospace; }
    .app-bottomnav { position:fixed; bottom:0; left:0; right:0; z-index:950; background:#fff; border-top:3px solid #000; display:flex; justify-content:space-around; padding:6px 4px calc(6px + env(safe-area-inset-bottom)); font-family:'Space Mono',monospace; }
    .bn-item { flex:1; text-align:center; text-decoration:none; color:#000; font-size:9px; font-weight:700; padding:4px 2px; border-radius:8px; display:flex; flex-direction:column; align-items:center; gap:2px; }
    .bn-item span.ico { font-size:18px; line-height:1; }
    .bn-item.active { background:#FFEB3B; border:2px solid #000; }
  </style>
  <header class="app-topbar">
    <div style="font-weight:900;font-size:16px;">⚡ BIZSUITE PRO</div>
    <div style="display:flex;align-items:center;gap:6px;">
      <button onclick="triggerManualInstall()" style="background:#00E676;border:2px solid #000;padding:4px 8px;font-size:10px;font-weight:900;border-radius:6px;cursor:pointer;">📲 APP</button>
      <span style="background:#FFEB3B;border:2px solid #000;padding:4px 7px;font-size:10px;font-weight:900;border-radius:6px;">${badge}</span>
      <button onclick="sessionStorage.clear();location.href='index.html'" style="background:#FF5252;color:#fff;border:2px solid #000;padding:4px 8px;font-size:10px;font-weight:900;border-radius:6px;cursor:pointer;">OUT</button>
    </div>
  </header>
  <nav class="app-bottomnav">
    <a href="dashboard.html" class="bn-item ${active==='dash'?'active':''}"><span class="ico">🏠</span>Home</a>
    <a href="invoice.html" class="bn-item ${active==='inv'?'active':''}"><span class="ico">🧾</span>Invoice</a>
    <a href="nach.html" class="bn-item ${active==='nach'?'active':''}"><span class="ico">✍️</span>NACH</a>
    <a href="stamp.html" class="bn-item ${active==='stamp'?'active':''}"><span class="ico">🟦</span>Stamp</a>
    <a href="collect.html" class="bn-item ${active==='collect'?'active':''}"><span class="ico">📲</span>UPI</a>
    <a href="toolbox.html" class="bn-item ${active==='tool'?'active':''}"><span class="ico">🧰</span>Tools</a>
    <a href="forum.html" class="bn-item ${active==='forum'?'active':''}"><span class="ico">💬</span>Forum</a>
  </nav>`;
}
