/**
 * BizSuite Pro - Google Apps Script Backend
 * Database: Google Sheets | File Storage: Google Drive
 * Deploy as Web App: Execute as "Me", Who has access "Anyone"
 *
 * REQUIRED SHEET TABS:
 * 1. Users    : Email | Password | Name | Role | SubStatus | SubExpiry | BillsToday | LastBillDate
 * 2. Invoices : Timestamp | UserEmail | InvoiceNo | Date | DealerName | CustomerName | TotalAmount | PayloadJSON
 * 3. Forum    : Timestamp | Author | Title | Message
 * 4. Settings : Key | Value
 *    Add these rows in Settings:
 *      ADMIN_UPI         | mobileandmoreshop@ibl
 *      ADMIN_EMAIL       | bookstarhelp@gmail.com
 *      ADMIN_PASSWORD    | admin999
 *      DEALER_UNLOCK_PIN | 1999
 */

const SHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
const DRIVE_FOLDER_NAME = "BizSuite_Uploads";

// Default Dealers kept on server-side so they stay hidden until unlocked with Dealer PIN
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

function getSetting(key) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName("Settings");
  if (!sheet) return "";
  const data = sheet.getDataRange().getValues();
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
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const action = req.action;

    // 1. REGISTRATION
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

    // 2. LOGIN (Super Admin hidden in Settings tab + Normal Users in Users tab)
    if (action === "login") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      const adminPass = getSetting("ADMIN_PASSWORD");

      // Super Admin Check (Server-side only)
      if (
        adminEmail && adminPass &&
        String(req.email).toLowerCase() === adminEmail.toLowerCase() &&
        String(req.password) === adminPass
      ) {
        return jsonResponse({
          ok: true,
          user: {
            email: adminEmail,
            name: "Super Admin",
            role: "SUPER_ADMIN",
            subStatus: "PRO",
            subExpiry: "LIFETIME",
            billsToday: 0,
            lastBillDate: ""
          }
        });
      }

      // Normal User Check
      const sheet = ss.getSheetByName("Users");
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (
          String(data[i][0]).toLowerCase() === String(req.email).toLowerCase() &&
          String(data[i][1]) === String(req.password)
        ) {
          return jsonResponse({
            ok: true,
            user: {
              email: data[i][0],
              name: data[i][2],
              role: data[i][3],
              subStatus: data[i][4],
              subExpiry: data[i][5],
              billsToday: data[i][6],
              lastBillDate: data[i][7]
            }
          });
        }
      }
      return jsonResponse({ ok: false, msg: "Invalid Email or Password!" });
    }

    // 3. FORGOT PASSWORD (SEND TO REGISTERED EMAIL; ADMIN EMAIL BLOCKED)
    if (action === "forgotPassword") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      if (adminEmail && String(req.email).toLowerCase() === adminEmail.toLowerCase()) {
        return jsonResponse({ ok: false, msg: "Email not found in our database." });
      }

      const sheet = ss.getSheetByName("Users");
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toLowerCase() === String(req.email).toLowerCase()) {
          MailApp.sendEmail({
            to: data[i][0],
            subject: "BizSuite Pro - Password Recovery",
            body: `Namaste ${data[i][2]},\n\nYour registered password is: ${data[i][1]}\n\nPlease keep it secure and login again.\n- BizSuite Pro Admin`
          });
          return jsonResponse({ ok: true, msg: "Password sent to your registered email!" });
        }
      }
      return jsonResponse({ ok: false, msg: "Email not found in our database." });
    }

    // 4. DEFAULT DEALER LOGIN / UNLOCK (Server-side verification)
    if (action === "unlockDefaultDealers") {
      const storedPin = getSetting("DEALER_UNLOCK_PIN");
      if (storedPin && String(req.pin) === storedPin) {
        return jsonResponse({ ok: true, dealers: DEFAULT_DEALERS });
      }
      return jsonResponse({ ok: false, msg: "Invalid Dealer Unlock PIN!" });
    }

    // 5. SAVE INVOICE / BILL (2 FREE BILLS/DAY LIMIT)
    if (action === "saveInvoice") {
      const adminEmail = getSetting("ADMIN_EMAIL");
      const isSuperAdmin = adminEmail && String(req.email).toLowerCase() === adminEmail.toLowerCase();

      if (isSuperAdmin) {
        const invSheet = ss.getSheetByName("Invoices");
        invSheet.appendRow([new Date(), req.email, req.invoiceNo, req.date, req.dealerName, req.customerName, req.totalAmount, JSON.stringify(req.payload || {})]);
        return jsonResponse({ ok: true, msg: "Saved to Google Sheets (Admin)!", billsToday: 0 });
      }

      const uSheet = ss.getSheetByName("Users");
      const uData = uSheet.getDataRange().getValues();
      const today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
      let userRow = -1, role = "USER", subStatus = "FREE", billsToday = 0, lastDate = "";

      for (let i = 1; i < uData.length; i++) {
        if (String(uData[i][0]).toLowerCase() === String(req.email).toLowerCase()) {
          userRow = i + 1;
          role = uData[i][3];
          subStatus = uData[i][4];
          billsToday = Number(uData[i][6]) || 0;
          lastDate = String(uData[i][7]);
          break;
        }
      }

      if (userRow === -1) return jsonResponse({ ok: false, msg: "User not found!" });
      if (lastDate !== today) billsToday = 0;

      if (role !== "SUPER_ADMIN" && subStatus !== "PRO" && billsToday >= 2) {
        return jsonResponse({ ok: false, limitReached: true, msg: "Daily limit of 2 free bills reached! Subscribe to PRO for unlimited billing." });
      }

      const invSheet = ss.getSheetByName("Invoices");
      invSheet.appendRow([new Date(), req.email, req.invoiceNo, req.date, req.dealerName, req.customerName, req.totalAmount, JSON.stringify(req.payload || {})]);
      uSheet.getRange(userRow, 7, 1, 2).setValues([[billsToday + 1, today]]);

      return jsonResponse({ ok: true, msg: "Saved to Google Sheets!", billsToday: billsToday + 1 });
    }

    // 6. GET INVOICES
    if (action === "getInvoices") {
      const invSheet = ss.getSheetByName("Invoices");
      const data = invSheet.getDataRange().getValues();
      const results = [];
      for (let i = 1; i < data.length; i++) {
        if (req.role === "SUPER_ADMIN" || String(data[i][1]).toLowerCase() === String(req.email).toLowerCase()) {
          results.push({
            invoiceNo: data[i][2], date: data[i][3], dealerName: data[i][4],
            customerName: data[i][5], totalAmount: data[i][6], payload: JSON.parse(data[i][7] || "{}")
          });
        }
      }
      return jsonResponse({ ok: true, invoices: results.reverse() });
    }

    // 7. UPLOAD FILE TO GOOGLE DRIVE
    if (action === "uploadDrive") {
      const folder = getOrCreateFolder();
      const decoded = Utilities.base64Decode(String(req.base64Data).split(",")[1] || req.base64Data);
      const blob = Utilities.newBlob(decoded, req.mimeType, req.fileName);
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return jsonResponse({ ok: true, fileUrl: file.getUrl() });
    }

    // 8. OPEN FORUM
    if (action === "getForum") {
      const fSheet = ss.getSheetByName("Forum");
      const data = fSheet.getDataRange().getValues();
      const posts = [];
      for (let i = 1; i < data.length; i++) {
        posts.push({ time: data[i][0], author: data[i][1], title: data[i][2], message: data[i][3] });
      }
      return jsonResponse({ ok: true, posts: posts.reverse() });
    }

    if (action === "postForum") {
      const fSheet = ss.getSheetByName("Forum");
      fSheet.appendRow([new Date(), req.author, req.title, req.message]);
      return jsonResponse({ ok: true, msg: "Posted to Open Forum!" });
    }

    // 9. ADMIN: UPGRADE USER TO PRO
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
