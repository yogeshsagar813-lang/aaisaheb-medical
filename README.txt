AAISAHEB MEDICAL - BUILD 0.11.6 - FINAL TEST PACKAGE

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

VERSION NOTE
Build markers in index.html and service-worker cache are 0.11.6 / v11-6. This README corrects the stale v0.11.5 label that was present in the earlier package documentation. No claim is made that Firebase Console settings or Firestore Rules have been deployed; those must be checked in the Firebase project.


Build 0.11.7 UI update:
- Retail dashboard home screen with navigation tiles for existing modules.
- Dashboard medicine search searches only medicines already saved in Medicine Master and displays their saved composition, company and schedule.
- Medicine Master list now shows composition clearly.
- No online drug database lookup is included; composition must be entered/verified by the store operator.
