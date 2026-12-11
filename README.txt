AAISAHEB MEDICAL - V0.10 TEST PROTOTYPE

This is an installable offline-first web app prototype, NOT a native Android APK and NOT ready for real pharmacy billing or statutory record keeping.

V0.9 adds Firebase Email/Password authentication and MANUAL Cloud Backup/Restore for the signed-in user's own account. It stores versioned backup records under users/{uid}/backups in Firestore. Upload writes a new generation and switches the manifest only after all records are uploaded. Restore validates all expected records and downloads a local JSON safety copy before replacing local data.

IMPORTANT: This is NOT automatic/live synchronization and does NOT merge concurrent changes. Use only one phone at a time: on phone A, upload Cloud Backup; on phone B, log in with the same account and Restore; after making changes on B, upload again before restoring on A. Do not enter bills on both phones at the same time. A Cloud Upload replaces the previous cloud snapshot.

FIRESTORE RULES (publish these in Firebase Console > Firestore Database > Rules):
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/backups/{backupId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}

Firebase Console must have Authentication > Email/Password enabled. Both devices must use the same account. Never share the password or OTP. Firestore rules must be published before Cloud Backup/Restore will work. The Firebase web API key is public client configuration; data access is controlled by Authentication and Firestore Rules.

Current prototype areas: medicine master, suppliers, purchase entry, batch-wise stock, human/veterinary basic billing, loose-unit price calculation, bill history, print preview, JSON backup/restore, stock adjustment, customer sales return, purchase return, basic daily sales summary, basic H1 sales extraction, bill detail edit/cancel audit trail, device-local PIN gate, A4/80mm print layout selection.

Important limitations:
- Manual Cloud Backup/Restore only; no automatic background sync, live sync, conflict resolution, multi-user roles, or multi-device simultaneous billing.
- Do not treat cloud backup as a statutory record system. Keep required records and supplier invoices separately.
- PIN lock is device/browser-local and depends on Web Crypto; it is not a professionally audited security system. Use HTTPS.
- H1 output is not a legally validated statutory register. Verify current Drugs Rules and required fields/retention with the Drug Inspector/pharmacist.
- A4/80mm selection changes print CSS only; actual printer pairing and device-specific print testing are not implemented.
- Profit, cash/UPI settlement, GST, OCR, supplier invoice image archive, advanced audit, and regulatory validation are not implemented.
- Batch stock is tracked in packs; billing quantities are units. Verify pack size and all stock before use.
- Customer returns may restore stock only when expiry is valid; operator must inspect returned goods physically before reselling.
- Do not use this prototype as the sole statutory sales/purchase record.

This ZIP contains source files; it is not an APK. Test on non-production/sample data before relying on it.

V0.10 maintenance change: bumped the service-worker cache version and added firebase-auth.js to the local app shell cache list. Firebase SDK imports still require internet for account/cloud operations; core app pages/data remain device-local while offline. This is a source package, not an APK.
