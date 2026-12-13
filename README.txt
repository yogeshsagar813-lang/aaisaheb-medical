AAISAHEB MEDICAL - V0.11.5 FINAL CANDIDATE (TEST BUILD)

Offline-first web app prototype for testing only. It is not a native Android APK and is not ready for real pharmacy billing or statutory record keeping.

V0.11.5 adds strict local database checks before Cloud upload, aborts restore if a local safety snapshot cannot be stored, and validates Cloud manifest counts and every chunk index/size before replacing local data. It includes Firebase Email/Password login, versioned Cloud Backup/Restore, debounced automatic upload after local saves when online, first-sync retry when internet returns, old app-cache cleanup, and a local pre-restore recovery snapshot.

When restoring Cloud data, the current phone's local database is first copied into a separate browser storage key. After restore, use “पूर्वीचा डेटा डाउनलोड” in Settings to download that saved snapshot if needed. This recovery copy is stored only in that browser; clearing browser data can remove it. If the browser cannot store the safety copy, restore is aborted.

Use one phone at a time. Before switching phones, wait until the first phone reports Cloud Sync complete, then log in on the other phone. On first login, if a cloud snapshot exists and this phone has local records, choose carefully: OK restores cloud data; Cancel uploads this phone's local snapshot. Do not bill on both phones simultaneously. This build does not merge concurrent edits or enforce an exclusive device lock.

Cloud data is stored under users/{uid}/backups in Firestore. Firestore Rules required:
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/backups/{backupId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}

Firebase Console must have Authentication > Email/Password enabled. Both devices must use the same account. Never share password or OTP.

Important limitations: automatic upload is a whole-database snapshot, not live merge; if two phones are used simultaneously, the later cloud snapshot can replace the earlier one. Keep separate statutory records and supplier invoices. H1 output is not legally validated; verify required fields and retention with the Drug Inspector/pharmacist. Printer pairing, GST, cash/UPI settlement, profit accounting, supplier invoice archive, multi-user roles, and regulatory validation are not complete. PIN is device/browser-local. Test thoroughly before any real pharmacy use.
