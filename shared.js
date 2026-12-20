const API_ENDPOINT = window.BIZSUITE_PROXY_URL || "https://script.google.com/macros/s/AKfycbyJcabM3YiQlitzYLM5XDDeorp6KgB87q6tRU1EFV2MlpE286GoLtrLXhZpTAJA8KNe/exec";
const ADMIN_UPI = "mobileandmoreshop@ibl";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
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
  bar.style.cssText = "position:fixed;bottom:74px;left:12px;right:12px;background:#0F172A;color:#fff;padding:12px 16px;z-index:9998;display:flex;align-items:center;justify-content:space-between;gap:12px;border-radius:16px;box-shadow:0 12px 28px rgba(15,23,42,0.22);font-family:'Plus Jakarta Sans',sans-serif;";
  bar.innerHTML = `
    <div style="font-size:12px;line-height:1.35;">
      <strong style="display:block;font-size:13px;">Install BizSuite Pro</strong>
      <span style="color:#CBD5E1;font-size:11px;">Add to home screen for app-like speed</span>
    </div>
    <div style="display:flex;gap:8px;flex-shrink:0;">
      <button id="pwaInstallBtn" style="background:#3B82F6;color:#fff;border:none;padding:8px 14px;font-weight:700;font-size:12px;border-radius:10px;cursor:pointer;">Install</button>
      <button onclick="this.closest('#pwaInstallBar').remove()" style="background:rgba(255,255,255,0.12);color:#fff;border:none;padding:8px 10px;font-size:12px;border-radius:10px;cursor:pointer;">✕</button>
    </div>`;
  document.body.appendChild(bar);
  document.getElementById("pwaInstallBtn").onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      bar.remove();
    } else {
      alert("Browser menu (⋮) -> 'Install app' / 'Add to Home screen' tap korun.");
    }
  };
}

function triggerManualInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => { deferredPrompt = null; });
  } else {
    alert("Android-e install korte: Chrome menu (⋮) -> 'Install app' ba 'Add to Home screen' tap korun.");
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

// QR-based Donate Popup for non-admin, non-PRO users
function initDonatePopup() {
  const user = getSessionUser();
  if (!user || user.role === "SUPER_ADMIN" || user.subStatus === "PRO") return;

  const ensureQrLib = () => new Promise((resolve) => {
    if (window.QRCode) return resolve();
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    s.onload = resolve;
    document.head.appendChild(s);
  });

  const showPopup = async () => {
    if (document.getElementById("donateRonasModal")) return;
    await ensureQrLib();
    const modal = document.createElement("div");
    modal.id = "donateRonasModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(6px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";
    const upiUri = `upi://pay?pa=${ADMIN_UPI}&pn=BizSuite%20Pro&cu=INR`;
    modal.innerHTML = `
      <div style="background:#FFFFFF;border:1px solid #E2E8F0;box-shadow:0 24px 48px rgba(15,23,42,0.2);padding:24px;max-width:360px;width:100%;font-family:'Plus Jakarta Sans',sans-serif;text-align:center;border-radius:24px;">
        <div style="display:inline-flex;align-items:center;gap:6px;background:#EFF6FF;color:#1D4ED8;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700;margin-bottom:10px;">
          💛 Support & Upgrade
        </div>
        <h2 style="font-size:18px;font-weight:800;color:#0F172A;margin:0 0 6px;">Scan QR to Donate</h2>
        <p style="font-size:12px;color:#64748B;margin:0 0 14px;line-height:1.45;">
          Free plan allows 2 bills/day. Scan the UPI QR below to support Admin & unlock PRO (unlimited bills, no popups).
        </p>
        <div id="donateQrCanvas" style="display:inline-flex;padding:12px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:18px;box-shadow:0 4px 12px rgba(15,23,42,0.06);margin-bottom:12px;"></div>
        <div style="font-size:11px;font-weight:700;color:#334155;background:#F8FAFC;border:1px solid #E2E8F0;padding:6px 10px;border-radius:10px;margin-bottom:14px;user-select:all;">
          ${ADMIN_UPI}
        </div>
        <div style="display:flex;gap:8px;">
          <a href="${upiUri}" style="background:#1E40AF;color:#fff;padding:12px;font-weight:700;font-size:13px;text-decoration:none;flex:1;border-radius:14px;">Pay via UPI App</a>
          <button onclick="document.getElementById('donateRonasModal').remove()" style="background:#F1F5F9;color:#334155;border:none;padding:12px 16px;font-weight:700;font-size:13px;cursor:pointer;border-radius:14px;">Later</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    new QRCode(document.getElementById("donateQrCanvas"), {
      text: upiUri, width: 148, height: 148, colorDark: "#0F172A", colorLight: "#FFFFFF", correctLevel: QRCode.CorrectLevel.H
    });
  };

  setTimeout(showPopup, 15000);
  setInterval(showPopup, 90000);
}

// Ronas IT clean minimal top bar + floating bottom navigation bar
function renderBrutalNav(active) {
  const u = getSessionUser();
  if (!u) return "";
  const badge = u.role === "SUPER_ADMIN" ? "Admin" : (u.subStatus === "PRO" ? "PRO" : `Free ${u.billsToday || 0}/2`);
  return `
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    body { padding-bottom: 78px !important; }
    .ronas-top { position:sticky; top:0; z-index:900; background:rgba(255,255,255,0.92); backdrop-filter:blur(12px); border-bottom:1px solid #E2E8F0; padding:10px 16px; display:flex; align-items:center; justify-content:space-between; font-family:'Plus Jakarta Sans',sans-serif; }
    .ronas-bottom { position:fixed; bottom:0; left:0; right:0; z-index:950; background:rgba(255,255,255,0.96); backdrop-filter:blur(14px); border-top:1px solid #E2E8F0; display:flex; justify-content:space-around; padding:8px 4px calc(8px + env(safe-area-inset-bottom)); font-family:'Plus Jakarta Sans',sans-serif; }
    .rb-item { flex:1; text-align:center; text-decoration:none; color:#64748B; font-size:10px; font-weight:600; padding:4px 2px; border-radius:10px; display:flex; flex-direction:column; align-items:center; gap:2px; transition:color .15s; }
    .rb-item span.ico { font-size:18px; line-height:1.1; }
    .rb-item.active { color:#1E40AF; font-weight:800; }
  </style>
  <header class="ronas-top">
    <div style="display:flex;align-items:center;gap:8px;">
      <div style="width:28px;height:28px;border-radius:9px;background:#1E40AF;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;">⚡</div>
      <span style="font-weight:800;font-size:15px;color:#0F172A;letter-spacing:-0.02em;">BizSuite Pro</span>
    </div>
    <div style="display:flex;align-items:center;gap:6px;">
      <button onclick="triggerManualInstall()" style="background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;padding:5px 9px;font-size:11px;font-weight:700;border-radius:9px;cursor:pointer;">Install</button>
      <span style="background:#F1F5F9;color:#334155;padding:5px 8px;font-size:11px;font-weight:700;border-radius:9px;">${badge}</span>
      <button onclick="sessionStorage.clear();location.href='index.html'" style="background:#FEF2F2;color:#DC2626;border:1px solid #FECACA;padding:5px 8px;font-size:11px;font-weight:700;border-radius:9px;cursor:pointer;">Exit</button>
    </div>
  </header>
  <nav class="ronas-bottom">
    <a href="dashboard.html" class="rb-item ${active==='dash'?'active':''}"><span class="ico">🏠</span>Home</a>
    <a href="invoice.html" class="rb-item ${active==='inv'?'active':''}"><span class="ico">🧾</span>Invoice</a>
    <a href="nach.html" class="rb-item ${active==='nach'?'active':''}"><span class="ico">✍️</span>NACH</a>
    <a href="stamp.html" class="rb-item ${active==='stamp'?'active':''}"><span class="ico">🟦</span>Stamp</a>
    <a href="collect.html" class="rb-item ${active==='collect'?'active':''}"><span class="ico">📲</span>UPI</a>
    <a href="toolbox.html" class="rb-item ${active==='tool'?'active':''}"><span class="ico">🧰</span>Toolbox</a>
    <a href="forum.html" class="rb-item ${active==='forum'?'active':''}"><span class="ico">💬</span>Forum</a>
  </nav>`;
}
