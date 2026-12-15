// AAISAHEB MEDICAL - Firebase account + versioned Cloud Backup/Restore + automatic single-device-at-a-time sync.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch, deleteDoc } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBhPxNyJgvGFd8oZscG0UfhhKkBMwXz9EM",
  authDomain: "aaisaheb-medical-stores.firebaseapp.com",
  projectId: "aaisaheb-medical-stores",
  storageBucket: "aaisaheb-medical-stores.firebasestorage.app",
  messagingSenderId: "1021503233187",
  appId: "1:1021503233187:web:306c4d8718f1a098c17316",
  measurementId: "G-VE19J9X4PV"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const cloud = getFirestore(app);
const status = document.getElementById('cloudStatus');
const syncStatus = document.getElementById('syncStatus');
const email = document.getElementById('cloudEmail');
const password = document.getElementById('cloudPassword');
const uploadBtn = document.getElementById('cloudUpload');
const restoreBtn = document.getElementById('cloudRestore');
const safetyBtn = document.getElementById('cloudSafetyDownload');
const LOCAL_KEY = 'aaisaheb-medical-v01';
const SAFETY_KEY = 'aaisaheb-medical-before-cloud-restore-v1';
const DATA_KEYS = ['medicines','suppliers','purchases','bills','batches','adjustments','salesReturns','purchaseReturns','auditLog','supplierPayments','customerPayments','refillReminders'];
const CHUNK_SIZE = 1; // one record per document keeps Firestore document size predictable
const AUTO_PREFIX = 'aaisaheb-auto-sync-ready-';
let currentUser = null;
let busy = false;
let syncTimer = null;
let suppressAuto = false;
let preparingUid = null;
let retryFirstSyncWhenReady = false;
const autoKey = () => AUTO_PREFIX + (currentUser?.uid || '');
function autoReady() { return !!currentUser && localStorage.getItem(autoKey()) === 'yes'; }
function markAutoReady() { if (currentUser) localStorage.setItem(autoKey(), 'yes'); }

function friendlyError(e) {
  const code = e?.code || '';
  const known = {
    'auth/operation-not-allowed': 'Firebase Console मध्ये Authentication → Email/Password सुरू करा.',
    'auth/email-already-in-use': 'हा Email आधीच वापरात आहे. Login करा.',
    'auth/weak-password': 'Password किमान 6 अक्षरांचा ठेवा.',
    'auth/invalid-email': 'Email पत्ता तपासा.',
    'auth/invalid-credential': 'Email किंवा Password चुकीचा आहे.',
    'permission-denied': 'Firestore Rules Publish झाले आहेत का तपासा. योग्य Rules नसल्यास डेटा पाठवला जाणार नाही.'
  };
  status.textContent = known[code] || ('Firebase त्रुटी: ' + (e?.message || 'पुन्हा प्रयत्न करा.'));
}
function setBusy(value) {
  busy = value;
  uploadBtn.disabled = value || !currentUser;
  restoreBtn.disabled = value || !currentUser;
}
function localDatabase() {
  let value;
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) throw new Error('या फोनमध्ये अॅपचा डेटा सापडला नाही. आधी अॅपमध्ये डेटा सेव्ह करा.');
  try { value = JSON.parse(raw); }
  catch { throw new Error('या फोनमधील डेटा वाचता आला नाही. Cloud Backup थांबवला आहे; डेटा बदललेला नाही.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('स्थानिक डेटाची रचना चुकीची आहे. Cloud Backup थांबवला आहे.');
  // These five collections exist in the original app database. Missing one can
  // indicate an incomplete/corrupt database, so never silently upload it empty.
  for (const key of ['medicines','suppliers','purchases','bills','batches']) {
    if (!Array.isArray(value[key])) throw new Error('स्थानिक डेटामधील ' + key + ' विभाग उपलब्ध नाही. Cloud Backup थांबवला आहे.');
  }
  const result = {};
  for (const key of DATA_KEYS) {
    if (value[key] !== undefined && !Array.isArray(value[key])) throw new Error(key + ' विभागाची रचना चुकीची आहे. Cloud Backup थांबवला आहे.');
    result[key] = Array.isArray(value[key]) ? value[key] : [];
  }
  return result;
}
function downloadLocalSafetyCopy(raw = localStorage.getItem(LOCAL_KEY)) {
  if (!raw) throw new Error('सध्याचा स्थानिक डेटा सापडला नाही; सुरक्षित प्रत तयार करता आली नाही.');
  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'aaisaheb-medical-before-cloud-restore-' + new Date().toISOString().slice(0,10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function downloadStoredSafetyCopy() {
  const raw = localStorage.getItem(SAFETY_KEY);
  if (!raw) { syncStatus.textContent = 'या फोनवर Cloud Restore आधीची सुरक्षा प्रत उपलब्ध नाही.'; return; }
  downloadLocalSafetyCopy(raw);
  syncStatus.textContent = 'Cloud Restore आधीची सुरक्षा प्रत डाउनलोड केली. Downloads फोल्डर तपासा.';
}
function split(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}
async function commitOps(ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(cloud);
    for (const op of ops.slice(i, i + 400)) {
      if (op.type === 'set') batch.set(op.ref, op.data);
      else batch.delete(op.ref);
    }
    await batch.commit();
  }
}

// Uploads a new generation first, then switches the manifest. If upload fails,
// the previous generation remains available and is not deleted.
async function uploadCloud(automatic = false) {
  if (!currentUser || busy) return;
  if (!automatic && !confirm('या फोनमधील संपूर्ण डेटा Cloud Backup म्हणून सेव्ह करायचा? आधीचा Cloud Backup नवीन डेटाने बदलेल. दुसऱ्या फोनवरील वेगळ्या नोंदी यात आपोआप मिसळल्या जाणार नाहीत.')) return;
  setBusy(true); syncStatus.textContent = 'डेटा तपासत आहे…';
  try {
    const data = localDatabase();
    const root = collection(cloud, 'users', currentUser.uid, 'backups');
    const manifestRef = doc(root, 'current');
    const oldManifestSnap = await getDoc(manifestRef);
    const oldManifest = oldManifestSnap.exists() ? oldManifestSnap.data() : null;
    const generation = Date.now().toString(36) + '-' + crypto.randomUUID().slice(0,8);
    const ops = [];
    const counts = {};
    for (const key of DATA_KEYS) {
      const groups = split(data[key], CHUNK_SIZE);
      counts[key] = data[key].length;
      groups.forEach((records, index) => {
        const id = `${generation}_${key}_${String(index).padStart(5,'0')}`;
        ops.push({ type: 'set', ref: doc(root, id), data: { generation, key, index, records } });
      });
    }
    await commitOps(ops);
    await setDoc(manifestRef, { generation, counts, updatedAt: new Date().toISOString(), schema: 1 });
    syncStatus.textContent = 'Cloud Backup सेव्ह झाला. जुन्या Cloud आवृत्तीची साफसफाई सुरू आहे…';
    if (oldManifest?.generation && oldManifest.generation !== generation) {
      const oldDocs = await getDocs(root);
      const deletes = oldDocs.docs.filter(d => d.id !== 'current' && d.data().generation === oldManifest.generation).map(d => ({ type:'delete', ref:d.ref }));
      await commitOps(deletes);
    }
    markAutoReady();
    syncStatus.textContent = 'Cloud Sync पूर्ण: ' + Object.values(counts).reduce((a,b)=>a+b,0) + ' नोंदी. Automatic Sync सुरू आहे.';
  } catch (e) {
    syncStatus.textContent = 'Cloud Backup अयशस्वी. स्थानिक डेटा बदललेला नाही.';
    friendlyError(e);
  } finally { setBusy(false); }
}

async function restoreCloud(automatic = false) {
  if (!currentUser || busy) return;
  if (!automatic && !confirm('Cloud मधील संपूर्ण डेटाने या फोनमधील स्थानिक डेटा बदलला जाईल. आधी सध्याच्या फोनच्या डेटाची JSON सुरक्षा प्रत डाउनलोड होईल. पुढे जायचे?')) return;
  setBusy(true); syncStatus.textContent = 'Cloud Backup शोधत आहे…';
  try {
    // Save a complete recovery snapshot before any network request or overwrite.
    // If browser storage is full, abort safely rather than proceeding without it.
    const localBeforeRestore = localStorage.getItem(LOCAL_KEY);
    if (localBeforeRestore) {
      try { localStorage.setItem(SAFETY_KEY, localBeforeRestore); }
      catch { throw new Error('या फोनमध्ये सुरक्षा प्रत ठेवण्यासाठी जागा नाही. Cloud Restore थांबवला आहे; जुना डेटा सुरक्षित आहे.'); }
    }
    const root = collection(cloud, 'users', currentUser.uid, 'backups');
    const manifestSnap = await getDoc(doc(root, 'current'));
    if (!manifestSnap.exists()) throw new Error('Cloud Backup सापडला नाही. आधी पहिल्या फोनवर Cloud Backup करा.');
    const manifest = manifestSnap.data();
    if (manifest.schema !== 1 || !manifest.generation || !manifest.counts) throw new Error('Cloud Backup ची रचना ओळखता आली नाही.');
    const restored = {};
    const docs = await getDocs(root);
    for (const key of DATA_KEYS) {
      // Older cloud snapshots predate the two payment-ledger collections.
      // Treat only these newly introduced collections as empty when absent.
      const legacyOptional = key === 'supplierPayments' || key === 'customerPayments' || key === 'refillReminders';
      const rawCount = manifest.counts[key] === undefined && legacyOptional ? 0 : manifest.counts[key];
      if (!Number.isSafeInteger(rawCount) || rawCount < 0 || rawCount > 1000000) throw new Error(key + ' च्या Cloud नोंदींची संख्या वैध नाही. स्थानिक डेटा बदललेला नाही.');
      const count = rawCount;
      const expected = Math.ceil(count / CHUNK_SIZE);
      const chunks = docs.docs.filter(d => d.id !== 'current' && d.data().generation === manifest.generation && d.data().key === key).sort((a,b)=>a.data().index-b.data().index);
      if (chunks.length !== expected) throw new Error(key + ' च्या Cloud नोंदी अपूर्ण आहेत. स्थानिक डेटा बदललेला नाही.');
      const records = [];
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i].data();
        if (chunk.index !== i || !Array.isArray(chunk.records) || chunk.records.length !== 1) throw new Error(key + ' च्या Cloud नोंदींचा क्रम/आकार चुकीचा आहे. स्थानिक डेटा बदललेला नाही.');
        records.push(...chunk.records);
      }
      restored[key] = records;
      if (restored[key].length !== count) throw new Error(key + ' मधील नोंदींची संख्या जुळत नाही. स्थानिक डेटा बदललेला नाही.');
    }
    for (const key of ['medicines','suppliers','purchases','bills','batches']) {
      if (!Array.isArray(restored[key])) throw new Error('Cloud मधील ' + key + ' विभाग वैध नाही. स्थानिक डेटा बदललेला नाही.');
    }
    // The pre-restore local snapshot is already stored under SAFETY_KEY.
    // Offer a separate download control because mobile browsers may block
    // downloads started after asynchronous Firestore requests.
    localStorage.setItem(LOCAL_KEY, JSON.stringify(restored));
    safetyBtn.disabled = !localStorage.getItem(SAFETY_KEY);
    markAutoReady();
    suppressAuto = true;
    syncStatus.textContent = 'Cloud Restore पूर्ण. आधीचा स्थानिक डेटा या फोनमध्ये सुरक्षित प्रत म्हणून ठेवला आहे. गरज असल्यास “पूर्वीचा डेटा डाउनलोड” दाबा. अॅप Refresh होत आहे.';
    status.textContent = 'लॉगिन झाले: ' + currentUser.email;
    setTimeout(() => location.reload(), 1200);
  } catch (e) {
    syncStatus.textContent = 'Cloud Restore अयशस्वी. स्थानिक डेटा बदललेला नाही.';
    friendlyError(e);
  } finally { setBusy(false); }
}

function scheduleAutoSync() {
  if (!currentUser || !autoReady() || suppressAuto || !navigator.onLine) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    if (!currentUser || !autoReady() || !navigator.onLine) return;
    if (busy) { scheduleAutoSync(); return; }
    uploadCloud(true);
  }, 1800);
}
window.addEventListener('aaisaheb-local-save', scheduleAutoSync);
window.addEventListener('online', () => {
  if (!currentUser) return;
  if (preparingUid === currentUser.uid) { retryFirstSyncWhenReady = true; return; }
  if (autoReady()) {
    syncStatus.textContent = 'Internet परत आले. Cloud Sync सुरू होत आहे…';
    scheduleAutoSync();
  } else {
    syncStatus.textContent = 'Internet परत आले. पहिला Cloud Sync पुन्हा तपासत आहे…';
    prepareFirstSync(currentUser);
  }
});

async function prepareFirstSync(user) {
  if (!user || autoReady() || preparingUid === user.uid) return;
  preparingUid = user.uid;
  try {
    const root = collection(cloud, 'users', user.uid, 'backups');
    const snap = await getDoc(doc(root, 'current'));
    let local = null;
    try { local = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch {}
    const localCount = local ? DATA_KEYS.reduce((n,k)=>n+(Array.isArray(local[k])?local[k].length:0),0) : 0;
    if (snap.exists()) {
      if (localCount > 0) {
        const useCloud = confirm('या फोनमध्ये आधीपासून ' + localCount + ' नोंदी आहेत आणि Cloud वरही Backup आहे. OK = Cloud मधील डेटा या फोनवर आणा (आधी सुरक्षा प्रत डाउनलोड होईल). Cancel = या फोनचा डेटा Cloud वर पाठवा.');
        if (useCloud) await restoreCloud(true); else await uploadCloud(true);
      } else {
        syncStatus.textContent = 'Cloud मधील जुना डेटा आणत आहे…';
        await restoreCloud(true);
      }
    } else if (localCount > 0) {
      syncStatus.textContent = 'पहिला Cloud Backup तयार होत आहे…';
      await uploadCloud(true);
    } else {
      syncStatus.textContent = 'Cloud वर डेटा नाही. आधी औषध/बिल नोंद सेव्ह करा; Automatic Sync सुरू होईल.';
      markAutoReady();
    }
  } catch (e) { syncStatus.textContent = 'पहिला Sync सुरू झाला नाही. स्थानिक डेटा सुरक्षित आहे. ' + (e?.message || ''); }
  finally {
    if (preparingUid === user.uid) preparingUid = null;
    if (retryFirstSyncWhenReady && currentUser?.uid === user.uid && !autoReady()) {
      retryFirstSyncWhenReady = false;
      if (navigator.onLine) setTimeout(() => prepareFirstSync(user), 500);
    }
  }
}

document.getElementById('cloudCreate').addEventListener('click', async () => {
  if (!email.value.trim() || password.value.length < 6) { status.textContent = 'Email आणि किमान 6 अक्षरांचा Password भरा.'; return; }
  status.textContent = 'खाते तयार होत आहे…';
  try { await createUserWithEmailAndPassword(auth, email.value.trim(), password.value); } catch (e) { friendlyError(e); }
});
document.getElementById('cloudLogin').addEventListener('click', async () => {
  if (!email.value.trim() || !password.value) { status.textContent = 'Email आणि Password भरा.'; return; }
  status.textContent = 'लॉगिन होत आहे…';
  try { await signInWithEmailAndPassword(auth, email.value.trim(), password.value); } catch (e) { friendlyError(e); }
});
document.getElementById('cloudLogout').addEventListener('click', async () => {
  try { await signOut(auth); password.value = ''; } catch (e) { friendlyError(e); }
});
uploadBtn.addEventListener('click', uploadCloud);
restoreBtn.addEventListener('click', restoreCloud);
safetyBtn.addEventListener('click', downloadStoredSafetyCopy);
safetyBtn.disabled = !localStorage.getItem(SAFETY_KEY);
onAuthStateChanged(auth, user => {
  currentUser = user;
  setBusy(false);
  if (user) {
    status.textContent = 'लॉगिन झाले: ' + user.email;
    syncStatus.textContent = 'खाते तपासत आहे…';
    password.value = '';
    if (autoReady()) {
      // Retry any local changes that were saved while offline, including when
      // the app is reopened while the phone is already online.
      if (navigator.onLine) {
        syncStatus.textContent = 'जुना Pending Backup तपासत आहे…';
        scheduleAutoSync();
      } else {
        syncStatus.textContent = 'Internet नाही. स्थानिक नोंदी सुरक्षित; Internet आल्यावर Backup होईल.';
      }
    } else {
      prepareFirstSync(user);
    }
  } else {
    status.textContent = 'लॉगिन केलेले नाही. आधी Firebase Console मध्ये Email/Password सुरू करा.';
    clearTimeout(syncTimer);
    syncStatus.textContent = 'लॉगिन केल्यानंतर Automatic Cloud Sync उपलब्ध होईल.';
  }
});
