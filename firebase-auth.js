// AAISAHEB MEDICAL - Firebase account + automatic cloud backup and safe first restore.
// One device at a time: automatic merge of simultaneous edits from multiple devices is not supported.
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
const LOCAL_KEY = 'aaisaheb-medical-v01';
const DATA_KEYS = ['medicines','suppliers','purchases','bills','batches','adjustments','salesReturns','purchaseReturns','auditLog'];
const CHUNK_SIZE = 1; // one record per document keeps Firestore document size predictable
let currentUser = null;
let busy = false;
let autoSyncEnabled = false;
let autoSyncTimer = null;
let autoSyncAgain = false;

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
  try { value = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); }
  catch { throw new Error('या फोनमधील डेटा वाचता आला नाही. Restore करू नका.'); }
  if (!value || typeof value !== 'object') throw new Error('या फोनमध्ये अॅपचा डेटा सापडला नाही. आधी अॅपमध्ये डेटा सेव्ह करा.');
  const result = {};
  for (const key of DATA_KEYS) result[key] = Array.isArray(value[key]) ? value[key] : [];
  return result;
}
function downloadLocalSafetyCopy() {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) throw new Error('सध्याचा स्थानिक डेटा सापडला नाही; सुरक्षित प्रत तयार करता आली नाही.');
  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'aaisaheb-medical-before-cloud-restore-' + new Date().toISOString().slice(0,10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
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
  if (!currentUser || busy) { if (automatic) autoSyncAgain = true; return; }
  if (!automatic && !confirm('या फोनमधील संपूर्ण डेटा Cloud Backup म्हणून सेव्ह करायचा? आधीचा Cloud Backup नवीन डेटाने बदलेल. दुसऱ्या फोनवरील वेगळ्या नोंदी यात आपोआप मिसळल्या जाणार नाहीत.')) return;
  setBusy(true); syncStatus.textContent = automatic ? 'बदल Cloud वर आपोआप सेव्ह होत आहेत…' : 'डेटा तपासत आहे…';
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
    syncStatus.textContent = automatic ? 'Automatic Sync पूर्ण: ' + Object.values(counts).reduce((a,b)=>a+b,0) + ' नोंदी Cloud वर सेव्ह.' : 'Cloud Backup यशस्वी: ' + Object.values(counts).reduce((a,b)=>a+b,0) + ' नोंदी.';
  } catch (e) {
    syncStatus.textContent = 'Cloud Backup अयशस्वी. स्थानिक डेटा बदललेला नाही.';
    friendlyError(e);
  } finally { setBusy(false); if (autoSyncAgain) { autoSyncAgain = false; scheduleAutoSync(); } }
}

async function restoreCloud(automatic = false) {
  if (!currentUser || busy) return;
  if (!automatic && !confirm('Cloud मधील संपूर्ण डेटाने या फोनमधील स्थानिक डेटा बदलला जाईल. आधी सध्याच्या फोनच्या डेटाची JSON सुरक्षा प्रत डाउनलोड होईल. पुढे जायचे?')) return;
  setBusy(true); syncStatus.textContent = automatic ? 'पहिला Cloud Backup या रिकाम्या फोनवर आणत आहे…' : 'Cloud Backup शोधत आहे…';
  try {
    const root = collection(cloud, 'users', currentUser.uid, 'backups');
    const manifestSnap = await getDoc(doc(root, 'current'));
    if (!manifestSnap.exists()) throw new Error('Cloud Backup सापडला नाही. आधी पहिल्या फोनवर Cloud Backup करा.');
    const manifest = manifestSnap.data();
    if (manifest.schema !== 1 || !manifest.generation || !manifest.counts) throw new Error('Cloud Backup ची रचना ओळखता आली नाही.');
    const restored = {};
    const docs = await getDocs(root);
    for (const key of DATA_KEYS) {
      const count = Number(manifest.counts[key] || 0);
      const expected = Math.ceil(count / CHUNK_SIZE);
      const chunks = docs.docs.filter(d => d.data().generation === manifest.generation && d.data().key === key).sort((a,b)=>(a.data().index||0)-(b.data().index||0));
      if (chunks.length !== expected) throw new Error(key + ' च्या Cloud नोंदी अपूर्ण आहेत. स्थानिक डेटा बदललेला नाही.');
      restored[key] = chunks.flatMap(d => Array.isArray(d.data().records) ? d.data().records : []);
      if (restored[key].length !== count) throw new Error(key + ' मधील नोंदींची संख्या जुळत नाही. स्थानिक डेटा बदललेला नाही.');
    }
    // Ensure existing local data can be recovered before replacing it.
    if (localStorage.getItem(LOCAL_KEY)) downloadLocalSafetyCopy();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(restored));
    syncStatus.textContent = automatic ? 'Cloud मधील जुना डेटा या रिकाम्या फोनवर आला. अॅप Refresh होत आहे…' : 'Cloud Restore पूर्ण. सुरक्षिततेसाठी अॅप Refresh करा. आधीची स्थानिक प्रत डाउनलोड झाली आहे.';
    status.textContent = 'लॉगिन झाले: ' + currentUser.email;
    setTimeout(() => location.reload(), 1200);
  } catch (e) {
    syncStatus.textContent = 'Cloud Restore अयशस्वी. स्थानिक डेटा बदललेला नाही.';
    friendlyError(e);
  } finally { setBusy(false); }
}

function scheduleAutoSync() {
  if (!currentUser || !autoSyncEnabled) return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(() => {
    if (!navigator.onLine) { syncStatus.textContent = 'इंटरनेट नाही. डेटा फोनमध्ये सुरक्षित आहे; इंटरनेट आल्यावर Cloud Sync होईल.'; return; }
    uploadCloud(true);
  }, 2500);
}

window.addEventListener('aaisaheb-local-save', scheduleAutoSync);
window.addEventListener('online', () => { if (currentUser && autoSyncEnabled) scheduleAutoSync(); });

async function initialCloudCheck(user) {
  try {
    const local = localDatabase();
    const hasLocalData = DATA_KEYS.some(k => local[k].length > 0);
    const root = collection(cloud, 'users', user.uid, 'backups');
    const snap = await getDoc(doc(root, 'current'));
    if (snap.exists() && !hasLocalData) { await restoreCloud(true); return; }
    if (!snap.exists() && hasLocalData && navigator.onLine) { await uploadCloud(true); return; }
    autoSyncEnabled = true;
    syncStatus.textContent = hasLocalData ? 'Automatic Sync सुरू आहे. बदल Save झाल्यावर Cloud वर आपोआप जातील. एकावेळी एकाच फोनवर काम करा.' : 'Cloud Backup रिकामा आहे. पहिली नोंद Save केल्यावर Automatic Sync सुरू होईल.';
  } catch (e) { autoSyncEnabled = true; syncStatus.textContent = 'Automatic Sync सुरू; Cloud तपासताना अडचण. इंटरनेट आणि Firestore Rules तपासा.'; friendlyError(e); }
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
uploadBtn.addEventListener('click', () => uploadCloud(false));
restoreBtn.addEventListener('click', () => restoreCloud(false));
onAuthStateChanged(auth, user => {
  currentUser = user;
  setBusy(false);
  if (user) {
    status.textContent = 'लॉगिन झाले: ' + user.email;
    autoSyncEnabled = false;
    syncStatus.textContent = 'Cloud कनेक्शन तपासत आहे…';
    password.value = '';
    initialCloudCheck(user);
  } else {
    autoSyncEnabled = false;
    status.textContent = 'लॉगिन केलेले नाही. आधी Firebase Console मध्ये Email/Password सुरू करा.';
    syncStatus.textContent = 'लॉगिन केल्यानंतर Automatic Cloud Sync उपलब्ध होईल.';
  }
});
