/**
 * BizSuite Pro - 100% Cloud Backend (Google Sheets + Google Drive)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone"
 */

const SHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
const DRIVE_FOLDER_NAME = "BizSuite_Uploads";

const DEFAULT_DEALERS = [
  { id: "skg", name: "SRI KRISHNA GLOBAL", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: N/A", address: "Vill PO:-Harishchandrapur Thanamor, Near Coparative Bank", contact: "9434048196 / 7864012686", gstin: "19AXVPS4018A1Z8" },
  { id: "sonu", name: "M/S SONU ELECTRONICS", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: Tejaswani Sha", address: "Dag No-661, Mouja-128, Harishchandrapur, Malda", contact: "9832916214 / 9073248504", gstin: "19GCQPS0204A1ZQ" },
  { id: "mobsol", name: "MOBILE SOLUTION", short_addr: "H.C.Pur, Malda", prop: "Proprietor: Chinmoy Ghosh", address: "Vill+P.O.- Kushida (School Road), P.S.- H.C.Pur, Dist.- Malda", contact: "9635401252", gstin: "19BUSPG5051N1ZY" },
  { id: "mistore", name: "MI STORE / SAKIB TELECOM", short_addr: "Malda", prop: "Proprietor: Jamiul Aktar", address: "Near H.C.Pur Electric Office, Malda, 732125", contact: "9635667517 / 9734168156", gstin: "19BSHPA3091H2ZR" },
  { id: "mobzone", name: "MOBILE ZONE & ELECTRIC", short_addr: "Chanchal, Malda", prop: "Proprietor: Abdul Kabir", address: "Jalalpur (Near PNB Bank), Chanchal, Malda", contact: "8637384700", gstin: "19CNKPN4726M1ZA" },
  { id: "mishba", name: "MISHBA MOBILE CENTRE", short_addr: "H.C.Pur, Malda", prop: "Proprietor: N/A", address: "Samukha (Near Rail gate) H.C.Pur Dist- Malda", contact: "9733494546", gstin: "19CTDPA9730M1ZC" },
  { id: "srabani", name: "SRABANI MOBILE CENTRE", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: Gopiharan Saha", address: "Offosite Harishchandrapur Post Office, Malda", contact: "8116563137", gstin: "19FQSPS5954Q1Z8" },
  { id: "samim", name: "SAMIM MOBILE CENTRE", short_addr: "H.C.Pur, Malda", prop: "Proprietor: Samim Akhter", address: "Vill. & P.O-Dahua (Near Bisram Ghar) H.C.Pur, Malda", contact: "9734149621 / 7001397843", gstin: "19BTIPA4451K1ZK" },
  { id: "sahil", name: "SAHIL ELECTRONICS", short_addr: "Tulshihata, Malda", prop: "Proprietor: Afajuddin", address: "Bhabanipur Bridge, Tulshihata New Market", contact: "9800022016 / 6294410493", gstin: "19DMPPA3521L1ZU" }
];

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) sheet.appendRow(headers);
  } else if (sheet.getLastRow() === 0 && headers && headers.length) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function initDatabase() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  ensureSheet(ss, "Users", ["Email", "Password", "Name", "Role", "SubStatus", "SubExpiry", "BillsToday", "LastBillDate"]);
  ensureSheet(ss, "Invoices", ["Timestamp", "UserEmail", "InvoiceNo", "Date", "DealerName", "CustomerName", "TotalAmount", "PayloadJSON"]);
  ensureSheet(ss, "Dealers", ["Timestamp", "UserEmail", "DealerID", "Name", "Prop", "Address", "ShortAddr", "Contact", "GSTIN"]);
  ensureSheet(ss, "NachVault", ["Timestamp", "UserEmail", "SignerName", "FileUrl", "PayloadJSON"]);
  ensureSheet(ss, "StampVault", ["Timestamp", "UserEmail", "ShopName", "DPAmount", "PayloadJSON"]);
  ensureSheet(ss, "CollectHistory", ["Timestamp", "UserEmail", "Company", "Agent", "Customer", "LoanID", "Amount", "UPI"]);
  ensureSheet(ss, "Forum", ["Timestamp", "Author", "Title", "Message"]);
  const settings = ensureSheet(ss, "Settings", ["Key", "Value"]);
  if (settings.getLastRow() === 1) {
    settings.appendRow(["ADMIN_UPI", "mobileandmoreshop@ibl"]);
    settings.appendRow(["ADMIN_EMAIL", "bookstarhelp@gmail.com"]);
    settings.appendRow(["ADMIN_PASSWORD", "admin999"]);
    settings.appendRow(["DEALER_UNLOCK_PIN", "1999"]);
  }
  return ss;
}

function getSetting(key) {
  const ss = initDatabase();
  const data = ss.getSheetByName("Settings").getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) return String(data[i][1]).trim();
  }
  return "";
}

function getOrCreateFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  initDatabase();
  return jsonResponse({ ok: true, status: "BizSuite Pro Cloud API Ready" });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const ss = initDatabase();
    const action = req.action;

    if (action === "register") {
      const sheet = ss.getSheetByName("Users");
      const data = sheet.getDataRange().getValues();
      const adminEmail = getSetting("ADMIN_EMAIL");
      if (adminEmail && String(req.email).toLowerCase() === adminEmail.toLowerCase()) {
        return jsonResponse({ ok: false, msg: "Email already registered!" });
      }
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toLowerCase() === String(req.email).toLowerCase()) {
          return jsonResponse({ ok: false, msg: "Email already registered!" });
        }
      }
      const today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
      sheet.appendRow([req.email, req.password, req.name, "USER", "FREE", "", 0, today]);
      return jsonResponse({ ok: true, msg: "Registration successful! Please login." });
    }

    if (action === "login") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      const adminPass = getSetting("ADMIN_PASSWORD");
      if (adminEmail && adminPass && String(req.email).toLowerCase() === adminEmail.toLowerCase() && String(req.password) === adminPass) {
        return jsonResponse({ ok: true, user: { email: adminEmail, name: "Super Admin", role: "SUPER_ADMIN", subStatus: "PRO", subExpiry: "LIFETIME", billsToday: 0, lastBillDate: "" } });
      }
      const data = ss.getSheetByName("Users").getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toLowerCase() === String(req.email).toLowerCase() && String(data[i][1]) === String(req.password)) {
          return jsonResponse({ ok: true, user: { email: data[i][0], name: data[i][2], role: data[i][3], subStatus: data[i][4], subExpiry: data[i][5], billsToday: data[i][6], lastBillDate: data[i][7] } });
        }
      }
      return jsonResponse({ ok: false, msg: "Invalid Email or Password!" });
    }

    if (action === "forgotPassword") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      if (adminEmail && String(req.email).toLowerCase() === adminEmail.toLowerCase()) {
        return jsonResponse({ ok: false, msg: "Email not found in our database." });
      }
      const data = ss.getSheetByName("Users").getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toLowerCase() === String(req.email).toLowerCase()) {
          MailApp.sendEmail({ to: data[i][0], subject: "BizSuite Pro - Password Recovery", body: `Namaste ${data[i][2]},\n\nYour registered password is: ${data[i][1]}\n\n- BizSuite Pro Admin` });
          return jsonResponse({ ok: true, msg: "Password sent to your registered email!" });
        }
      }
      return jsonResponse({ ok: false, msg: "Email not found in our database." });
    }

    if (action === "unlockDefaultDealers") {
      const storedPin = getSetting("DEALER_UNLOCK_PIN");
      if (storedPin && String(req.pin) === storedPin) {
        return jsonResponse({ ok: true, dealers: DEFAULT_DEALERS });
      }
      return jsonResponse({ ok: false, msg: "Invalid Dealer Unlock PIN!" });
    }

    if (action === "saveDealer") {
      const d = req.dealer;
      ss.getSheetByName("Dealers").appendRow([new Date(), req.email, d.id, d.name, d.prop, d.address, d.short_addr, d.contact, d.gstin]);
      return jsonResponse({ ok: true, msg: "Dealer saved to cloud!" });
    }

    if (action === "getDealers") {
      const data = ss.getSheetByName("Dealers").getDataRange().getValues();
      const dealers = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          dealers.push({ id: data[i][2], name: data[i][3], prop: data[i][4], address: data[i][5], short_addr: data[i][6], contact: data[i][7], gstin: data[i][8] });
        }
      }
      return jsonResponse({ ok: true, dealers });
    }

    if (action === "saveInvoice") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      const isSuperAdmin = adminEmail && String(req.email).toLowerCase() === adminEmail.toLowerCase();
      if (!isSuperAdmin) {
        const uSheet = ss.getSheetByName("Users");
        const uData = uSheet.getDataRange().getValues();
        const today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
        let userRow = -1, role = "USER", subStatus = "FREE", billsToday = 0, lastDate = "";
        for (let i = 1; i < uData.length; i++) {
          if (String(uData[i][0]).toLowerCase() === String(req.email).toLowerCase()) {
            userRow = i + 1; role = uData[i][3]; subStatus = uData[i][4]; billsToday = Number(uData[i][6]) || 0; lastDate = String(uData[i][7]); break;
          }
        }
        if (userRow === -1) return jsonResponse({ ok: false, msg: "User not found!" });
        if (lastDate !== today) billsToday = 0;
        if (role !== "SUPER_ADMIN" && subStatus !== "PRO" && billsToday >= 2) {
          return jsonResponse({ ok: false, limitReached: true, msg: "Daily limit of 2 free bills reached! Subscribe to PRO for unlimited billing." });
        }
        uSheet.getRange(userRow, 7, 1, 2).setValues([[billsToday + 1, today]]);
      }
      ss.getSheetByName("Invoices").appendRow([new Date(), req.email, req.invoiceNo, req.date, req.dealerName, req.customerName, req.totalAmount, JSON.stringify(req.payload || {})]);
      return jsonResponse({ ok: true, msg: "Invoice saved to Google Sheets!" });
    }

    if (action === "getInvoices") {
      const data = ss.getSheetByName("Invoices").getDataRange().getValues();
      const invoices = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          invoices.push({ invoiceNo: data[i][2], date: data[i][3], dealerName: data[i][4], customerName: data[i][5], totalAmount: data[i][6], payload: JSON.parse(data[i][7] || "{}") });
        }
      }
      return jsonResponse({ ok: true, invoices: invoices.reverse() });
    }

    if (action === "saveNach") {
      ss.getSheetByName("NachVault").appendRow([new Date(), req.email, req.signerName, req.fileUrl || "", JSON.stringify(req.payload || {})]);
      return jsonResponse({ ok: true, msg: "NACH record saved to cloud!" });
    }

    if (action === "getNach") {
      const data = ss.getSheetByName("NachVault").getDataRange().getValues();
      const items = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          items.push({ time: data[i][0], signerName: data[i][2], fileUrl: data[i][3], payload: JSON.parse(data[i][4] || "{}") });
        }
      }
      return jsonResponse({ ok: true, items: items.reverse() });
    }

    if (action === "saveStamp") {
      ss.getSheetByName("StampVault").appendRow([new Date(), req.email, req.shopName, req.dpAmount, JSON.stringify(req.payload || {})]);
      return jsonResponse({ ok: true, msg: "Stamp preset saved to cloud!" });
    }

    if (action === "getStamps") {
      const data = ss.getSheetByName("StampVault").getDataRange().getValues();
      const items = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          items.push({ time: data[i][0], shopName: data[i][2], dpAmount: data[i][3], payload: JSON.parse(data[i][4] || "{}") });
        }
      }
      return jsonResponse({ ok: true, items: items.reverse() });
    }

    if (action === "saveCollect") {
      ss.getSheetByName("CollectHistory").appendRow([new Date(), req.email, req.company, req.agent, req.customer, req.loanId, req.amount, req.upi]);
      return jsonResponse({ ok: true, msg: "Collect QR logged to cloud!" });
    }

    if (action === "getCollect") {
      const data = ss.getSheetByName("CollectHistory").getDataRange().getValues();
      const items = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          items.push({ time: data[i][0], company: data[i][2], agent: data[i][3], customer: data[i][4], loanId: data[i][5], amount: data[i][6], upi: data[i][7] });
        }
      }
      return jsonResponse({ ok: true, items: items.reverse().slice(0, 20) });
    }

    if (action === "uploadDrive") {
      const folder = getOrCreateFolder();
      const decoded = Utilities.base64Decode(String(req.base64Data).split(",")[1] || req.base64Data);
      const blob = Utilities.newBlob(decoded, req.mimeType, req.fileName);
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return jsonResponse({ ok: true, fileUrl: file.getUrl() });
    }

    if (action === "getForum") {
      const data = ss.getSheetByName("Forum").getDataRange().getValues();
      const posts = [];
      for (let i = 1; i < data.length; i++) {
        posts.push({ time: data[i][0], author: data[i][1], title: data[i][2], message: data[i][3] });
      }
      return jsonResponse({ ok: true, posts: posts.reverse() });
    }

    if (action === "postForum") {
      ss.getSheetByName("Forum").appendRow([new Date(), req.author, req.title, req.message]);
      return jsonResponse({ ok: true, msg: "Posted to Open Forum!" });
    }

    if (action === "upgradeUser") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      if (!adminEmail || String(req.adminEmail).toLowerCase() !== adminEmail.toLowerCase()) {
        return jsonResponse({ ok: false, msg: "Unauthorized: Super Admin only." });
      }
      const uSheet = ss.getSheetByName("Users");
      const data = uSheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toLowerCase() === String(req.targetEmail).toLowerCase()) {
          uSheet.getRange(i + 1, 5).setValue("PRO");
          return jsonResponse({ ok: true, msg: `${req.targetEmail} upgraded to PRO!` });
        }
      }
      return jsonResponse({ ok: false, msg: "Target user not found." });
    }

    return jsonResponse({ ok: false, msg: "Unknown action" });
  } catch (err) {
    return jsonResponse({ ok: false, msg: err.toString() });
  }
}
