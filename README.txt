AAISAHEB MEDICAL - BUILD 0.12.4 - FIXED TEST PACKAGE

This package contains the six files used by the current GitHub main branch:
app.js, firebase-auth.js, index.html, manifest.webmanifest, sw.js, and this README.

IMPORTANT: This is a test/prototype build, NOT a certified pharmacy billing system and NOT ready to replace statutory registers, validated billing software, or professional compliance review. Do not rely on it as the only record for real pharmacy transactions. Verify all calculations, stock movements, H1 records, printing, and legal requirements with the responsible pharmacist/Drug Inspector before any live use.

CLOUD BACKUP / RESTORE
- Firebase Email/Password authentication is used. Enable Authentication > Sign-in method > Email/Password in the Firebase Console.
- Firestore data is stored under users/{uid}/backups. Publish the following Firestore Rules:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/backups/{backupId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}

- Both phones must sign in with the same Firebase account.
- The app saves locally first. After a successful first cloud setup, later local saves trigger a debounced cloud snapshot when online. If offline, local data remains on that phone; the app retries when internet returns and when the app is reopened online.
- This is whole-database snapshot backup, not live record-by-record merging.
- Use ONLY ONE PHONE AT A TIME. On the first phone, wait until the status says Cloud Sync complete before switching. On the next phone, sign in and choose carefully: OK restores the Cloud copy to this phone; Cancel uploads this phone's local copy and replaces the Cloud snapshot. Never choose Cancel unless you are certain this phone has the newest complete data.
- The app does NOT enforce an exclusive device lock and does NOT merge simultaneous edits. If two phones are used at once, one full snapshot can replace the other.
- Before restoring, a local safety snapshot is kept in that browser. Use “पूर्वीचा डेटा डाउनलोड” to export it if needed. Clearing browser data can remove this local safety copy.

LOCAL BACKUP
Use Backup > Backup डाउनलोड regularly and keep the JSON file somewhere safe outside the phone. Test restore with sample data before depending on it.

KNOWN LIMITATIONS
- Not a native Android APK; it is a web app/PWA.
- No simultaneous multi-device merge or enforced device lock.
- H1 register and statutory compliance have not been legally validated.
- GST, cash/UPI settlement, profit accounting, supplier invoice archive, multi-user roles, and complete regulatory workflows are not implemented/validated.
- PIN is local to the browser/device and is not an account-level security control.
- Printer pairing and real-world print output need testing on the actual printer/browser.

BUILD 0.12.4 - MEDICINE REFILL REMINDERS
- Added a Medicine Refill Reminder page to save customer name, mobile number, medicine/tablet name, date supplied, and days of supply.
- The app calculates a reminder date 3 days before the estimated supply end date and shows due reminders on the dashboard.
- WhatsApp opens with the approved Marathi message including customer name, medicine name, and आईसाहेब मेडिकल • रेणापूर फाटा, रेणापूर. The operator must manually review and send; no automatic WhatsApp messages are sent.
- Reminder records are included in JSON backup/restore and Firebase cloud backup/restore. Older cloud backups remain compatible.
- This feature has not yet been tested on a real Android device; test with sample data before use.

VERSION NOTE
Current build markers: 0.12.4 / v12-4. A5 print selection and service-worker cache version are included. Firebase Console settings and Firestore Rules deployment are not verified by this repository update; check them in the Firebase project.


Build 0.11.7 UI update:
- Retail dashboard home screen with navigation tiles for existing modules.
- Dashboard medicine search searches only medicines already saved in Medicine Master and displays their saved composition, company and schedule.
- Medicine Master list now shows composition clearly.
- No online drug database lookup is included; composition must be entered/verified by the store operator.

BUILD 0.11.9 - CUSTOMER + SUPPLIER LEDGERS
- Supplier Ledger: supplier purchase entries grouped by supplier/invoice and supplier payment entries reduce the supplier balance.
- Customer Ledger: new bills support Cash, UPI, Credit, and Partial payment. Customer balance is calculated from the unpaid portion of bills minus recorded customer receipts.
- Customer payments are recorded separately from supplier payments; both ledgers remain independent.
- Customer payment history, supplier payment history, and ledger data are included in the normal local/cloud snapshot and JSON backup.
- Existing bills without a saved due amount are treated as fully paid for the new customer-ledger calculation; this avoids inventing historical customer debt.
- Existing localStorage database key is unchanged.
- This remains a test/prototype build. Verify all workflows with sample records before live pharmacy use. Do not treat it as validated statutory accounting software.


BUILD 0.12.2 - PURCHASE PAYMENT MODE FIX
- Purchase Entry now requires a selected Supplier.
- Purchase payment mode supports Credit, Cash, UPI and Partial.
- Supplier outstanding is calculated as purchase value minus amount already paid at purchase, then minus later Supplier Payment entries.
- Legacy purchase records without paymentMode remain treated as unpaid/credit to avoid silently removing existing supplier balances.
- For a multi-medicine supplier invoice entered as multiple purchase rows, allocate the invoice payment across those rows; do not enter the full invoice payment repeatedly.
- UI layout and existing database key remain unchanged.
- This is still a test build; validate with sample data and a local backup before live use.

BUILD 0.12.2 - LEDGER ACCOUNTING CORRECTIONS
- Existing supplier purchase/payment rows without supplier IDs are linked to a matching saved supplier by normalized name where possible.
- Purchase returns now create a supplier ledger credit using the matching purchase rate. If the same batch was purchased from multiple suppliers, the operator must choose the correct supplier/invoice; the app does not silently guess.
- Customer sales returns reduce the relevant customer's outstanding bill balance in Customer Udhar.
- Supplier overall outstanding summary now deducts supplier payment entries and purchase-return credits.
- Interface styling is based on the user's preferred 0.11.7 retail layout; supplier/customer ledger pages are additional modules.
- Syntax and archive integrity are checked. Real Android/browser, Firebase, printer, and end-to-end transaction testing are still required before live use.


BUILD 0.12.2 - CLOUD LEDGER DATA FIX
- Supplier Payment and Customer Payment collections are now included in Firebase snapshot upload and restore.
- Older cloud manifests created before these two collections existed remain restorable; the missing new collections are treated as empty rather than blocking restore.
- Supplier overall outstanding now deducts supplier purchase-return credits as well as payments.
- Supplier overpayment confirmation now calculates the current balance after purchase returns.
- The v0.11.7 stylesheet is retained exactly; the extra ledger tabs are additive.
- JavaScript syntax, static HTML ID references, cloud key inclusion, legacy manifest compatibility, stylesheet comparison, and ZIP integrity were checked. Live Firebase/Android interaction remains untested.


BUILD 0.12.4 - A5 PRINT UPDATE
- Print settings now include A4, A5 (half of A4), and Thermal 80mm.
- Bill printing selects the matching page size and uses compact 8mm margins for A4/A5 and 4mm for thermal.
- Fixed print CSS so the body rule no longer swallows the table styling.
- Service worker cache version bumped to v12-3 so updated files can load.
- Existing local database key, bill records, supplier ledger, and Firebase backup logic are unchanged.
- Test actual printer output and verify sample bills before live billing. This remains a test/prototype build, not certified pharmacy billing software.


Version 0.12.5: Medicine Master now stores Human/Veterinary type. Billing medicine dropdown filters by selected bill type. Existing medicines default to Human and can be reclassified with the 'प्रकार बदला' action in Medicine Master. Test on Android before live billing.


BUILD 0.12.6 - PURCHASE ENTRY OPTIONS
- Purchase Entry now supports supplier search by name/mobile and quick creation of a new supplier from the same screen; the new supplier is selected automatically.
- Supplier name and Drug Licence remain required; duplicate supplier name/mobile checks are applied.
- Manual purchase entry remains available without a bill attachment. Camera/photo and PDF attachment are optional and saved with the purchase record; saved files can be opened from Purchase Bill History.
- Photo attachments are compressed before saving; PDF attachments are limited to 550 KB to reduce local storage pressure. Attached bill files are included in the app's existing database snapshot/JSON backup because they are stored on the purchase record.
- Stock page includes a separate Manual Stock Add for opening/additional stock without a supplier ledger transaction. Use Purchase Entry when supplier payable and invoice records are required.
- Bill attachment is archival only: automatic OCR/data extraction from bill photos/PDFs is not included.
- This remains a prototype; test with sample data and take a backup before real transactions.


BUILD 0.12.11 - PURCHASE BILL OCR
- Purchase page can read invoice photos and PDFs using in-browser OCR (English print text), with up to five PDF pages.
- OCR drafts editable multi-medicine purchase rows. The operator must confirm supplier, medicine master match, batch, expiry, quantity, free quantity and rate before saving.
- Saving confirmed rows creates one purchase record per medicine and updates batch stock. Manual single-item purchase entry remains available.
- Uploaded photo/PDF is processed for reading only and is not stored with the purchase. Existing archived billAttachment copies are removed from the local database on app update; the original files on the user's phone are not touched.
- OCR accuracy depends on clear, straight, readable invoices. Verify every field before committing stock and supplier balances. OCR libraries load from public CDNs and therefore require internet access for OCR; ordinary manual entry remains available offline.
- This feature is a convenience draft, not validated invoice extraction or certified pharmacy accounting software.
