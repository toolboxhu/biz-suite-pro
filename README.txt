BizSuite Pro - Deployment Guide
===============================
1. Create a Google Sheet with 4 tabs:
   - Users    : Email | Password | Name | Role | SubStatus | SubExpiry | BillsToday | LastBillDate
   - Invoices : Timestamp | UserEmail | InvoiceNo | Date | DealerName | CustomerName | TotalAmount | PayloadJSON
   - Forum    : Timestamp | Author | Title | Message
   - Settings : Key | Value
     Add these rows in Settings:
       ADMIN_UPI         | mobileandmoreshop@ibl
       ADMIN_EMAIL       | bookstarhelp@gmail.com
       ADMIN_PASSWORD    | admin999
       DEALER_UNLOCK_PIN | 1999

2. Open Extensions -> Apps Script, paste Code.gs, and Deploy as Web App:
   - Execute as: Me
   - Who has access: Anyone

3. shared.js is already connected to your deployment ID:
   https://script.google.com/macros/s/AKfycbxbd0j95vRyp8APAC86D23bGTddnTQR-upiXGKO9gnx8dJH_TUGUBM58WFXM5sCb5Ti/exec

4. Default Dealer Login (all 9 dealers) is preserved in Code.gs (server-side)
   so NO secret PIN or dealer list is exposed in the frontend HTML/JS files.
