// Connected Google Apps Script Web App endpoint.
// For maximum security, route through a Cloudflare Worker proxy and set window.BIZSUITE_PROXY_URL.
const API_ENDPOINT = window.BIZSUITE_PROXY_URL || "https://script.google.com/macros/s/AKfycbxbd0j95vRyp8APAC86D23bGTddnTQR-upiXGKO9gnx8dJH_TUGUBM58WFXM5sCb5Ti/exec";
const ADMIN_UPI = "mobileandmoreshop@ibl";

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
  if (!API_ENDPOINT) {
    return { ok: false, msg: "Backend API endpoint not configured by Super Admin yet." };
  }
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
      <div style="background:#FFEB3B;border:4px solid #000;box-shadow:8px 8px 0 #000;padding:24px;max-width:420px;width:100%;font-family:'Space Mono',monospace;text-align:center;">
        <h2 style="font-size:20px;font-weight:900;margin:0 0 8px;">⚡ SUPPORT ADMIN & GO PRO</h2>
        <p style="font-size:13px;font-weight:700;margin:0 0 14px;">
          Free accounts can create 2 bills/day. Donate to Admin via UPI & upgrade to PRO for unlimited billing and zero popups!
        </p>
        <div style="background:#fff;border:3px solid #000;padding:10px;font-weight:900;font-size:15px;margin-bottom:14px;user-select:all;">
          UPI: ${ADMIN_UPI}
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <a href="upi://pay?pa=${ADMIN_UPI}&pn=BizSuiteAdmin&cu=INR" style="background:#00E676;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:10px 14px;font-weight:900;color:#000;text-decoration:none;flex:1;">PAY NOW</a>
          <button onclick="document.getElementById('donateBrutalModal').remove()" style="background:#fff;border:3px solid #000;box-shadow:4px 4px 0 #000;padding:10px 14px;font-weight:900;cursor:pointer;">CLOSE</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  };

  setTimeout(showPopup, 15000);
  setInterval(showPopup, 90000);
}

function renderBrutalNav(active) {
  const u = getSessionUser();
  if (!u) return "";
  const badge = u.role === "SUPER_ADMIN" ? "SUPER ADMIN" : (u.subStatus === "PRO" ? "PRO USER" : `FREE (${u.billsToday || 0}/2 Today)`);
  return `
  <nav style="background:#fff;border-bottom:4px solid #000;padding:12px 16px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;font-family:'Space Mono',monospace;">
    <div style="font-weight:900;font-size:18px;">⚡ BIZSUITE PRO</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;">
      <a href="dashboard.html" class="b-btn ${active==='dash'?'active':''}">HOME</a>
      <a href="invoice.html" class="b-btn ${active==='inv'?'active':''}">INVOICE</a>
      <a href="nach.html" class="b-btn ${active==='nach'?'active':''}">NACH</a>
      <a href="stamp.html" class="b-btn ${active==='stamp'?'active':''}">STAMP</a>
      <a href="collect.html" class="b-btn ${active==='collect'?'active':''}">COLLECT</a>
      <a href="toolbox.html" class="b-btn ${active==='tool'?'active':''}">TOOLBOX</a>
      <a href="forum.html" class="b-btn ${active==='forum'?'active':''}">FORUM</a>
    </div>
    <div style="display:flex;align-items:center;gap:8px;">
      <span style="background:#FFEB3B;border:2px solid #000;padding:4px 8px;font-size:11px;font-weight:900;">${badge}</span>
      <button onclick="sessionStorage.clear();location.href='index.html'" style="background:#FF5252;color:#fff;border:3px solid #000;padding:4px 10px;font-weight:900;cursor:pointer;">LOGOUT</button>
    </div>
  </nav>`;
}
