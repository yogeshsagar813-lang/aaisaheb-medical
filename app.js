const $ = (id) => document.getElementById(id);
const KEY = "aaisaheb-medical-v01";
const EMPTY_DB = () => ({
  medicines: [],
  suppliers: [],
  purchases: [],
  bills: [],
  batches: [],
});
let db;
try {
  db = JSON.parse(localStorage.getItem(KEY) || "null") || EMPTY_DB();
} catch {
  db = EMPTY_DB();
  alert(
    "जुना डेटा वाचताना अडचण आली. नवीन नोंदी करण्यापूर्वी उपलब्ध Backup तपासा."
  );
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
    window.dispatchEvent(new CustomEvent("aaisaheb-local-save"));
    return true;
  } catch (err) {
    alert(
      "डेटा सेव्ह झाला नाही. मोबाईलमध्ये जागा कमी असू शकते. लगेच Backup डाउनलोड करून जागा मोकळी करा."
    );
    return false;
  }
};
const money = (n) => "₹" + Number(n || 0).toFixed(2);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        c
      ])
  );
$("tabs").addEventListener("click", (e) => {
  let b = e.target.closest("button[data-page]");
  if (!b) return;
  document
    .querySelectorAll(".tabs button")
    .forEach((x) => x.classList.toggle("active", x === b));
  document
    .querySelectorAll(".page")
    .forEach((x) => x.classList.toggle("hidden", x.id !== b.dataset.page));
  render();
});
function ensureBatches() {
  if (!Array.isArray(db.batches)) db.batches = [];
  for (const m of db.medicines) {
    if (!db.batches.some((b) => b.medicineId === m.id)) {
      const old = +m.stock || 0;
      if (old > 0)
        db.batches.push({
          id: "legacy-" + (m.id || m.name),
          medicineId: m.id || m.name,
          medicine: m.name,
          batch: m.batch || "Opening stock",
          expiry: m.expiry || "",
          qty: old,
          createdAt: new Date().toISOString(),
          source: "Opening stock",
        });
      m.id = m.id || m.name;
    }
  }
}
ensureBatches();
save();
function options() {
  $("pSupplier").innerHTML =
    '<option value="">Supplier निवडा</option>' +
    db.suppliers
      .map((s, i) => `<option value="${i}">${esc(s.name)}</option>`)
      .join("");
  $("pMed").innerHTML =
    '<option value="">Medicine निवडा</option>' +
    db.medicines
      .map((m, i) => `<option value="${i}">${esc(m.name)}</option>`)
      .join("");
}
function render() {
  options();
  $("medList").innerHTML =
    db.medicines
      .map(
        (m, i) =>
          `<p>${esc(m.name)} <span class="muted">${esc(m.company)} • ${esc( m.salt )} • ${money(m.sell)} / strip • Stock ${db.batches .filter((b) => b.medicineId === (m.id || m.name)) .reduce( (a, b) => a + (+b.qty || 0), 0 )} pack</span> <button class="danger" onclick="delMed(${i})">Delete</button></p>`
      )
      .join("") || '<p class="muted">औषध नोंद नाही.</p>';
  $("stockList").innerHTML =
    '<table class="list"><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock (packs)</th></tr>' +
    db.batches
      .map(
        (b) =>
          `<tr><td>${esc(b.medicine)}</td><td>${esc(b.batch)}</td><td>${esc( b.expiry )}</td><td>${b.qty || 0}</td></tr>`
      )
      .join("") +
    "</table>";
  $("supplierList").innerHTML =
    db.suppliers
      .map(
        (s) =>
          `<p><b>${esc(s.name)}</b> <span class="muted">${esc( s.mobile )} • DL: ${esc(s.drug)}</span></p>`
      )
      .join("") || '<p class="muted">Supplier नोंद नाही.</p>';
  $("billList").innerHTML =
    db.bills
      .slice()
      .reverse()
      .map(
        (b) =>
          `<div class="panel"><b>${esc(b.no)} — ${esc( b.customer )}</b><div class="muted">${esc(b.date)} • ${esc( b.type )}</div><div class="right">${money( b.total )}</div><button class="secondary" onclick="printBill('${ b.id }')">Print</button></div>`
      )
      .join("") || '<p class="muted">बिल उपलब्ध नाही.</p>';
}
window.delMed = (i) => {
  if (confirm("औषध delete करायचे?")) {
    db.medicines.splice(i, 1);
    save();
    render();
  }
};
$("saveMed").onclick = () => {
  let name = $("mName").value.trim();
  if (!name) return alert("औषधाचे नाव भरा");
  if (db.medicines.some((m) => m.name.toLowerCase() === name.toLowerCase()))
    return alert("हे औषध आधीच सेव्ह आहे.");
  let med = {
    id: "med-" + Date.now(),
    name,
    company: $("mCompany").value,
    salt: $("mSalt").value,
    batch: $("mBatch").value,
    expiry: $("mExpiry").value,
    units: Math.max(1, +$("mUnits").value || 1),
    buy: +$("mBuy").value || 0,
    sell: +$("mSell").value || 0,
    stock: 0,
    schedule: $("mSchedule").value,
  };
  db.medicines.push(med);
  let opening = +$("mStock").value || 0;
  if (opening > 0)
    db.batches.push({
      id: "batch-" + Date.now(),
      medicineId: med.id,
      medicine: med.name,
      batch: med.batch || "Opening stock",
      expiry: med.expiry,
      qty: opening,
      createdAt: new Date().toISOString(),
      source: "Opening stock",
    });
  save();
  [
    "mName",
    "mCompany",
    "mSalt",
    "mBatch",
    "mExpiry",
    "mBuy",
    "mSell",
    "mStock",
  ].forEach((id) => ($(id).value = ""));
  render();
  alert("औषध सेव्ह झाले");
};
$("saveSupplier").onclick = () => {
  let name = $("sName").value.trim(),
    drug = $("sDrug").value.trim();
  if (!name || !drug) return alert("Supplier नाव आणि Drug Licence आवश्यक आहे");
  db.suppliers.push({
    name,
    drug,
    mobile: $("sMobile").value,
    address: $("sAddress").value,
    gst: $("sGst").value,
    contact: $("sContact").value,
    fssai: $("sFssai").value,
  });
  save();
  [
    "sName",
    "sDrug",
    "sMobile",
    "sAddress",
    "sGst",
    "sContact",
    "sFssai",
  ].forEach((id) => ($(id).value = ""));
  render();
};
$("pMed").onchange = () => {
  let m = db.medicines[+$("pMed").value];
  if (m) {
    $("pRate").value = m.buy;
    $("pSell").value = m.sell;
    $("pBatch").value = m.batch;
    $("pExpiry").value = m.expiry;
  }
};
$("savePurchase").onclick = () => {
  let i = +$("pMed").value,
    m = db.medicines[i],
    qty = +$("pQty").value;
  if (!m || qty < 1 || !$("pBatch").value.trim() || !$("pExpiry").value.trim())
    return alert("Medicine, quantity, Batch आणि Expiry भरा");
  let p = {
    supplier: $("pSupplier").selectedOptions[0]?.text || "",
    bill: $("pBill").value,
    date: $("pDate").value,
    medicine: m.name,
    batch: $("pBatch").value,
    expiry: $("pExpiry").value,
    qty,
    free: +$("pFree").value || 0,
    rate: +$("pRate").value || 0,
    sell: +$("pSell").value || 0,
  };
  m.id = m.id || m.name;
  let existing = db.batches.find(
    (b) => b.medicineId === m.id && b.batch === p.batch && b.expiry === p.expiry
  );
  if (existing) existing.qty += qty + p.free;
  else
    db.batches.push({
      id: "batch-" + Date.now() + "-" + Math.random().toString(16).slice(2),
      medicineId: m.id,
      medicine: m.name,
      batch: p.batch,
      expiry: p.expiry,
      qty: qty + p.free,
      createdAt: new Date().toISOString(),
      source: "Purchase",
    });
  m.batch = p.batch;
  m.expiry = p.expiry;
  m.buy = p.rate;
  m.sell = p.sell;
  db.purchases.push(p);
  if (!save()) return;
  render();
  alert("Purchase सेव्ह झाली आणि stock वाढला");
};
let rowCount = 0;
function addRow() {
  let id = ++rowCount,
    d = document.createElement("div");
  d.className = "itemrow";
  d.innerHTML = `<div><label>औषध</label><select class="bi-med"><option value="">निवडा</option>${db.medicines .map((m, i) => `<option value="${i}">${esc(m.name)}</option>`) .join( "" )}</select><label>Batch / Expiry / Stock</label><select class="bi-batch"><option value="">आधी औषध निवडा</option></select></div><div><label>Qty (units)</label><input class="bi-qty" type="number" min="1" value="1"></div><div><label>Amount</label><input class="bi-amt" type="number" min="0" step=".01" placeholder="₹"></div>`;
  let medSel = d.querySelector(".bi-med"),
    batchSel = d.querySelector(".bi-batch");
  medSel.addEventListener("change", () => {
    let m = db.medicines[+medSel.value];
    batchSel.innerHTML =
      '<option value="">Batch निवडा</option>' +
      db.batches
        .filter((b) => b.medicineId === (m?.id || m?.name))
        .map(
          (b) =>
            `<option value="${esc(b.id)}">${esc(b.batch)} • ${esc( b.expiry || "Expiry नाही" )} • ${b.qty} pack</option>`
        )
        .join("");
    if (batchSel.options.length === 2) batchSel.selectedIndex = 1;
    calc();
  });
  d.querySelectorAll("input,select").forEach((x) =>
    x.addEventListener("input", calc)
  );
  $("billItems").append(d);
  calc();
}
function calc() {
  let t = 0;
  document.querySelectorAll(".itemrow").forEach((r) => {
    let mi = db.medicines[+r.querySelector(".bi-med").value],
      q = +r.querySelector(".bi-qty").value || 0;
    if (mi) {
      let amt = q * (mi.sell / mi.units);
      r.querySelector(".bi-amt").value = amt.toFixed(2);
      t += amt;
    }
  });
  $("billTotal").textContent = money(t);
}
$("addBillItem").onclick = addRow;
$("saveBill").onclick = () => {
  let lines = [...document.querySelectorAll(".itemrow")].map((r) => {
    let m = db.medicines[+r.querySelector(".bi-med").value],
      q = +r.querySelector(".bi-qty").value || 0,
      b = db.batches.find((x) => x.id === r.querySelector(".bi-batch").value);
    if (!m || q < 1) return null;
    if (!b) return alert("प्रत्येक औषधासाठी Batch निवडा"), null;
    return {
      name: m.name,
      medicineId: m.id || m.name,
      batchId: b.id,
      batch: b.batch,
      expiry: b.expiry,
      qty: q,
      amount: +r.querySelector(".bi-amt").value || 0,
      unitRate: m.sell / m.units,
      unitsPerPack: m.units,
    };
  });
  if (!lines.length || lines.some((x) => !x))
    return alert(
      "प्रत्येक ओळीत औषध, quantity आणि Batch निवडा. कोणतेही अपूर्ण बिल सेव्ह केलेले नाही."
    );
  let needed = {};
  for (const l of lines) {
    let b = db.batches.find((x) => x.id === l.batchId);
    if (!b) return alert("Batch उपलब्ध नाही.");
    if (!l.expiry)
      return alert(l.name + " ची expiry नोंद नाही. Batch तपासून expiry भरा.");
    {
      let mt = /^(\d{1,2})\/(\d{4})$/.exec(l.expiry.trim());
      if (!mt) return alert(l.name + " ची expiry MM/YYYY स्वरूपात भरा.");
      let mm = +mt[1],
        yy = +mt[2];
      if (mm < 1 || mm > 12) return alert(l.name + " ची expiry चुकीची आहे.");
      if (
        yy < new Date().getFullYear() ||
        (yy === new Date().getFullYear() && mm < new Date().getMonth() + 1)
      )
        return alert(l.name + " expired आहे. बिल करता येणार नाही.");
    }
    needed[l.batchId] = (needed[l.batchId] || 0) + l.qty / l.unitsPerPack;
  }
  for (const [id, q] of Object.entries(needed)) {
    let b = db.batches.find((x) => x.id === id);
    if ((+b.qty || 0) + 1e-9 < q)
      return alert(
        b.medicine +
          " / " +
          b.batch +
          " साठी stock अपुरा आहे. उपलब्ध: " +
          b.qty +
          " pack."
      );
  }
  for (const [id, q] of Object.entries(needed)) {
    let b = db.batches.find((x) => x.id === id);
    b.qty = +(b.qty - q).toFixed(4);
  }
  let total = lines.reduce((a, l) => a + l.amount, 0),
    b = {
      id: Date.now().toString(),
      no: "ASM-" + String(db.bills.length + 1).padStart(5, "0"),
      date: new Date().toLocaleString(),
      type: $("billType").value,
      customer: $("cust").value,
      doctor: $("doctor").value,
      address: $("address").value,
      mobile: $("mobile").value,
      animal: $("animal").value,
      lines,
      total,
      h1Lines: lines.filter((l) => {
        let m = db.medicines.find((x) => (x.id || x.name) === l.medicineId);
        return m && String(m.schedule).trim().toUpperCase() === "H1";
      }),
    };
  db.bills.push(b);
  if (!save()) {
    db.bills.pop();
    for (const [id, q] of Object.entries(needed)) {
      let batch = db.batches.find((x) => x.id === id);
      if (batch) batch.qty = +(batch.qty + q).toFixed(4);
    }
    return;
  }
  $("billItems").innerHTML = "";
  rowCount = 0;
  ["cust", "doctor", "address", "mobile", "animal"].forEach(
    (id) => ($(id).value = "")
  );
  $("billTotal").textContent = money(0);
  render();
  alert("बिल सेव्ह झाले: " + b.no);
};
window.printBill = (id) => {
  let b = db.bills.find((x) => x.id === id);
  if (!b) return;
  let w = window.open("", "_blank");
  const paper =
    localStorage.getItem(PRINT_KEY) === "thermal" ? "80mm auto" : "A4";
  const pad = localStorage.getItem(PRINT_KEY) === "thermal" ? "4mm" : "20px";
  w.document.write(
    `<html><head><title>${ b.no }</title><style>@page{size:${paper};margin:${pad}}body{font:14px Arial;padding:${pad}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #aaa;padding:8px;text-align:left}</style></head><body><h2>AAISAHEB MEDICAL</h2><p>${ b.no } | ${b.date}</p><p>${esc(b.customer)} | ${esc( b.type )}</p><table><tr><th>Medicine</th><th>Qty</th><th>Amount</th></tr>${b.lines .map( (l) => `<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${money( l.amount )}</td></tr>` ) .join("")}</table><h3>Total: ${money(b.total)}</h3></body></html>`
  );
  w.document.close();
  w.print();
};
function downloadBackup(data, nameSuffix = "") {
  let blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download =
    "AAISAHEB-MEDICAL-BACKUP-" +
    new Date().toISOString().slice(0, 10) +
    nameSuffix +
    ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$("export").onclick = () => {
  downloadBackup({
    ...db,
    _backupInfo: {
      app: "AAISAHEB MEDICAL",
      format: 1,
      createdAt: new Date().toISOString(),
    },
  });
  $("backupMsg").textContent =
    "Backup डाउनलोड सुरू झाला. फाईल Downloads मध्ये आहे का ते तपासा.";
};
$("restoreFile").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    let d = JSON.parse(await f.text());
    for (const k of ["medicines", "suppliers", "purchases", "bills"])
      if (!Array.isArray(d[k])) throw Error("invalid " + k);
    for (const [key, arr] of Object.entries({
      medicines: d.medicines,
      suppliers: d.suppliers,
      purchases: d.purchases,
      bills: d.bills,
    }))
      if (arr.some((x) => !x || typeof x !== "object" || Array.isArray(x)))
        throw Error("invalid records");
    if (
      !confirm(
        "Restore करण्यापूर्वी सध्याच्या मोबाईलमधील डेटाचा सुरक्षा Backup डाउनलोड करू का?"
      )
    )
      return;
    downloadBackup(db, "-BEFORE-RESTORE");
    if (
      !confirm(
        "आता निवडलेला Backup restore करून सध्याचा डेटा बदलायचा का? आधीचा Backup डाउनलोड झाला आहे याची खात्री करा."
      )
    )
      return;
    let clean = {
      medicines: d.medicines,
      suppliers: d.suppliers,
      purchases: d.purchases,
      bills: d.bills,
      batches: Array.isArray(d.batches) ? d.batches : [],
      adjustments: Array.isArray(d.adjustments) ? d.adjustments : [],
      salesReturns: Array.isArray(d.salesReturns) ? d.salesReturns : [],
      purchaseReturns: Array.isArray(d.purchaseReturns)
        ? d.purchaseReturns
        : [],
      auditLog: Array.isArray(d.auditLog) ? d.auditLog : [],
    };
    let previous = db;
    db = clean;
    if (!save()) {
      db = previous;
      return;
    }
    render();
    $("backupMsg").textContent =
      "Restore पूर्ण. बिल, औषधे, Supplier आणि Purchase नोंदी तपासा.";
  } catch {
    alert("ही वैध AAISAHEB backup फाईल नाही. सध्याचा डेटा बदललेला नाही.");
  } finally {
    e.target.value = "";
  }
};
$("medSearch").oninput = () => {
  let q = $("medSearch").value.toLowerCase();
  [...$("medList").children].forEach(
    (x) => (x.hidden = !x.textContent.toLowerCase().includes(q))
  );
};
$("stockSearch").oninput = () => {
  let q = $("stockSearch").value.toLowerCase();
  [...$("stockList").querySelectorAll("tr")].forEach((x, i) => {
    if (i) x.hidden = !x.textContent.toLowerCase().includes(q);
  });
};
$("billSearch").oninput = () => {
  let q = $("billSearch").value.toLowerCase();
  [...$("billList").children].forEach(
    (x) => (x.hidden = !x.textContent.toLowerCase().includes(q))
  );
};
$("pDate").value = new Date().toISOString().slice(0, 10);
render();
addRow();

// Additional ledgers: stock adjustment, customer return, purchase return and daily sales.
for (const k of ["adjustments", "salesReturns", "purchaseReturns"])
  if (!Array.isArray(db[k])) db[k] = [];
function fillBatchSelect(id) {
  const el = $(id);
  if (!el) return;
  el.innerHTML =
    '<option value="">Batch निवडा</option>' +
    db.batches
      .map(
        (b) =>
          `<option value="${esc(b.id)}">${esc(b.medicine)} • ${esc( b.batch )} • ${esc(b.expiry || "")}</option>`
      )
      .join("");
}
function fillReturnBills() {
  const el = $("rBill");
  if (!el) return;
  el.innerHTML =
    '<option value="">बिल निवडा</option>' +
    db.bills
      .filter((b) => !b.cancelled)
      .map(
        (b) =>
          `<option value="${esc(b.id)}">${esc(b.no)} • ${esc( b.customer )} • ${money(b.total)}</option>`
      )
      .join("");
}
function fillReturnLines() {
  const bill = db.bills.find((b) => b.id === $("rBill").value);
  $("rLine").innerHTML =
    '<option value="">औषध निवडा</option>' +
    (bill?.lines || [])
      .map(
        (l, i) =>
          `<option value="${i}">${esc(l.name)} • ${esc(l.batch)} • Qty ${ l.qty }</option>`
      )
      .join("");
}
function renderLedgers() {
  fillBatchSelect("aBatch");
  fillBatchSelect("prBatch");
  fillReturnBills();
  $("adjustList").innerHTML = db.adjustments
    .slice()
    .reverse()
    .map(
      (x) =>
        `<p>${esc(x.date)} • ${esc(x.medicine)} / ${esc(x.batch)} • -${ x.qty } pack • ${esc(x.reason)}</p>`
    )
    .join("");
  $("returnList").innerHTML = db.salesReturns
    .slice()
    .reverse()
    .map(
      (x) =>
        `<p>${esc(x.date)} • ${esc(x.billNo)} • ${esc(x.medicine)} • ${ x.qty } units • ${money(x.amount)}</p>`
    )
    .join("");
}
$("saveAdjust").onclick = () => {
  const b = db.batches.find((x) => x.id === $("aBatch").value),
    q = +$("aQty").value;
  if (!b || !(q > 0)) return alert("Batch आणि योग्य quantity निवडा.");
  if ((+b.qty || 0) < q)
    return alert("उपलब्ध stock पेक्षा जास्त adjustment करता येणार नाही.");
  if (!confirm(`${b.medicine} ${b.batch} मधून ${q} pack कमी करायचे?`)) return;
  b.qty = +(b.qty - q).toFixed(4);
  db.adjustments.push({
    date: new Date().toLocaleString(),
    batchId: b.id,
    medicine: b.medicine,
    batch: b.batch,
    qty: q,
    reason: $("aReason").value,
  });
  if (!save()) return;
  render();
  renderLedgers();
  alert("Stock adjustment नोंदवले.");
};
$("rBill").onchange = fillReturnLines;
$("saveReturn").onclick = () => {
  const bill = db.bills.find((b) => b.id === $("rBill").value),
    idx = +$("rLine").value,
    line = bill?.lines?.[idx],
    q = +$("rQty").value;
  if (!bill || !line || !(q > 0))
    return alert("मूळ बिल, औषध आणि quantity निवडा.");
  const already = db.salesReturns
    .filter((x) => x.billId === bill.id && x.lineIndex === idx)
    .reduce((a, x) => a + x.qty, 0);
  if (already + q > line.qty)
    return alert(
      "मूळ बिलातील उरलेल्या quantity पेक्षा जास्त return घेता येणार नाही."
    );
  const med = db.medicines.find((m) => (m.id || m.name) === line.medicineId),
    batch = db.batches.find((b) => b.id === line.batchId);
  if (!med || !batch) return alert("मूळ Batch किंवा Medicine सापडत नाही.");
  let exp = /^(\d{1,2})\/(\d{4})$/.exec(String(line.expiry || ""));
  let expired =
    !exp ||
    +exp[1] < 1 ||
    +exp[1] > 12 ||
    +exp[2] < new Date().getFullYear() ||
    (+exp[2] === new Date().getFullYear() &&
      +exp[1] < new Date().getMonth() + 1);
  const amount = +(line.amount * (q / line.qty)).toFixed(2);
  if (
    !confirm(
      expired
        ? "हा माल expired/expiry अज्ञात आहे. तो saleable stock मध्ये परत जाणार नाही. Return record करायचा?"
        : "परत आलेला माल saleable stock मध्ये पुन्हा जोडायचा?"
    )
  )
    return;
  if (!expired)
    batch.qty = +(
      (+batch.qty || 0) +
      q / (line.unitsPerPack || med.units || 1)
    ).toFixed(4);
  db.salesReturns.push({
    date: new Date().toLocaleString(),
    billId: bill.id,
    billNo: bill.no,
    lineIndex: idx,
    medicine: line.name,
    batch: line.batch,
    qty: q,
    amount,
    reason: $("rReason").value,
    restocked: !expired,
  });
  if (!save()) return;
  render();
  renderLedgers();
  alert("Customer return नोंदवला.");
};
$("savePR").onclick = () => {
  const b = db.batches.find((x) => x.id === $("prBatch").value),
    q = +$("prQty").value;
  if (!b || !(q > 0)) return alert("Batch आणि quantity निवडा.");
  if ((+b.qty || 0) < q)
    return alert("उपलब्ध stock पेक्षा जास्त return करता येणार नाही.");
  if (!confirm(`${b.medicine} ${b.batch} चे ${q} pack supplier ला परत करायचे?`))
    return;
  b.qty = +(b.qty - q).toFixed(4);
  db.purchaseReturns.push({
    date: new Date().toLocaleString(),
    batchId: b.id,
    medicine: b.medicine,
    batch: b.batch,
    qty: q,
    reason: $("prReason").value,
  });
  if (!save()) return;
  render();
  renderLedgers();
  alert("Purchase return नोंदवला.");
};
function showDailyReport() {
  const d = $("reportDate").value;
  const bills = db.bills.filter((b) => {
    if (b.cancelled) return false;
    const raw = String(b.date || "");
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10) === d;
    const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m
      ? `${m[3]}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart( 2, "0" )}` === d
      : false;
  });
  const total = bills.reduce((a, b) => a + (+b.total || 0), 0);
  const count = bills.length;
  $(
    "reportResult"
  ).innerHTML = `<p>बिले: <b>${count}</b></p><p>एकूण विक्री: <b>${money( total )}</b></p><p class="muted">हा प्राथमिक sales total आहे. Cash/UPI विभागणी व अचूक profit अद्याप उपलब्ध नाही.</p>`;
}
$("refreshReport").onclick = showDailyReport;
$("reportDate").value = new Date().toISOString().slice(0, 10);
const oldRender = render;
render = function () {
  oldRender();
  renderLedgers();
};

// H1 sales register and bill audit trail (local device record).
if (!Array.isArray(db.auditLog)) db.auditLog = [];
function renderH1AndAudit() {
  const entries = [];
  for (const bill of db.bills) {
    if (bill.cancelled) continue;
    for (const line of bill.h1Lines || []) {
      entries.push({
        billNo: bill.no,
        date: bill.date,
        patient: bill.customer || "",
        doctor: bill.doctor || "",
        address: bill.address || "",
        medicine: line.name,
        quantity: line.qty,
        batch: line.batch || "",
      });
    }
  }
  const q = ($("h1Search")?.value || "").toLowerCase();
  $("h1List").innerHTML =
    entries
      .filter((x) => Object.values(x).join(" ").toLowerCase().includes(q))
      .reverse()
      .map(
        (x) =>
          `<div class="panel"><b>${esc(x.date)} • ${esc( x.billNo )}</b><p>Patient: ${esc(x.patient)} | Prescriber: ${esc( x.doctor )} | Address: ${esc(x.address)}</p><p>Medicine: ${esc( x.medicine )} | Qty: ${x.quantity} | Batch: ${esc(x.batch)}</p></div>`
      )
      .join("") || '<p class="muted">H1 विक्री नोंद उपलब्ध नाही.</p>';
  $("auditList").innerHTML =
    db.auditLog
      .slice()
      .reverse()
      .map(
        (x) =>
          `<p>${esc(x.date)} • ${esc(x.billNo)} • ${esc(x.action)} • ${esc( x.details || "" )}</p>`
      )
      .join("") || '<p class="muted">बदल / रद्द नोंद नाही.</p>';
}
$("h1Search").oninput = renderH1AndAudit;
const priorRenderForAudit = render;
render = function () {
  priorRenderForAudit();
  renderH1AndAudit();
};
window.cancelBill = (id) => {
  const b = db.bills.find((x) => x.id === id);
  if (!b || b.cancelled) return;
  if (
    !confirm(
      `${b.no} रद्द करायचे? उपलब्ध आणि न-expired Batch मध्ये विकलेला stock परत जोडला जाईल.`
    )
  )
    return;
  for (const l of b.lines || []) {
    const batch = db.batches.find((x) => x.id === l.batchId);
    if (!batch) continue;
    const exp = /^(\d{1,2})\/(\d{4})$/.exec(String(l.expiry || ""));
    const expired =
      !exp ||
      +exp[1] < 1 ||
      +exp[1] > 12 ||
      +exp[2] < new Date().getFullYear() ||
      (+exp[2] === new Date().getFullYear() &&
        +exp[1] < new Date().getMonth() + 1);
    if (!expired)
      batch.qty = +((+batch.qty || 0) + l.qty / (l.unitsPerPack || 1)).toFixed(
        4
      );
  }
  b.cancelled = true;
  b.cancelledAt = new Date().toLocaleString();
  db.auditLog.push({
    date: b.cancelledAt,
    billNo: b.no,
    action: "Bill Cancelled",
    details: "बिल रद्द; वैध batch stock restore केले",
  });
  if (!save()) return;
  render();
  alert("बिल रद्द झाले. इतिहास कायम ठेवला आहे.");
};
window.editBillDetails = (id) => {
  const b = db.bills.find((x) => x.id === id);
  if (!b || b.cancelled) return;
  const customer = prompt("ग्राहक / मालकाचे नाव", b.customer || "");
  if (customer === null) return;
  const doctor = prompt("डॉक्टर / पशुवैद्याचे नाव", b.doctor || "");
  if (doctor === null) return;
  const address = prompt("पत्ता", b.address || "");
  if (address === null) return;
  const before = `नाव: ${b.customer || ""}, डॉक्टर: ${b.doctor || ""}, पत्ता: ${ b.address || "" }`;
  b.customer = customer;
  b.doctor = doctor;
  b.address = address;
  db.auditLog.push({
    date: new Date().toLocaleString(),
    billNo: b.no,
    action: "Bill Details Edited",
    details:
      before +
      " → नाव: " +
      customer +
      ", डॉक्टर: " +
      doctor +
      ", पत्ता: " +
      address,
  });
  if (!save()) return;
  render();
  alert("बिलातील ग्राहक तपशील बदलले. बदलाची नोंद ठेवली आहे.");
};
// Add controls to each bill history card without changing its original invoice data.
const historyRender = render;
render = function () {
  historyRender();
  document.querySelectorAll("#billList .panel").forEach((card) => {
    const title = card.querySelector("b")?.textContent || "";
    const bill = db.bills.find((x) => title.startsWith(x.no + " — "));
    if (!bill) return;
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.innerHTML = bill.cancelled
      ? '<span class="muted">CANCELLED</span>'
      : `<button class="secondary" onclick="editBillDetails('${bill.id}')">तपशील Edit</button><button class="danger" onclick="cancelBill('${bill.id}')">बिल Cancel</button>`;
    card.append(actions);
  });
};

// Device-local PIN lock and print layout preference. PIN hash uses PBKDF2 via Web Crypto.
const PIN_KEY = "aaisaheb-medical-pin-v1",
  PRINT_KEY = "aaisaheb-medical-print-v1";
function pinOverlay() {
  let el = document.getElementById("pinGate");
  if (el) return el;
  el = document.createElement("div");
  el.id = "pinGate";
  el.style.cssText =
    "position:fixed;inset:0;background:#f4f7f4;z-index:9999;display:none;align-items:center;justify-content:center;padding:20px";
  el.innerHTML =
    '<div style="background:white;padding:24px;border-radius:14px;max-width:360px;width:100%;box-shadow:0 8px 30px #0002"><h2>AAISAHEB MEDICAL</h2><p id="gateText">PIN टाका</p><input id="gatePin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" placeholder="4 ते 8 अंक"><button id="gateUnlock" class="primary" style="width:100%;margin-top:12px">Unlock</button><p id="gateError" class="muted"></p></div>';
  document.body.append(el);
  el.querySelector("#gateUnlock").addEventListener("click", unlockApp);
  el.querySelector("#gatePin").addEventListener("keydown", (e) => {
    if (e.key === "Enter") unlockApp();
  });
  return el;
}
async function derivePin(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 120000,
      hash: "SHA-256",
    },
    key,
    256
  );
  return [...new Uint8Array(bits)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
function toHex(n = 16) {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function setPin() {
  const a = $("newPin").value,
    b = $("confirmPin").value;
  if (!/^\d{4,8}$/.test(a) || a !== b)
    return alert("4 ते 8 अंकांचा समान PIN दोनदा भरा.");
  if (!crypto?.subtle)
    return alert(
      "या browser मध्ये सुरक्षित PIN सुविधा उपलब्ध नाही. HTTPS वर उघडा."
    );
  const salt = toHex();
  const hash = await derivePin(a, salt);
  localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash }));
  $("newPin").value = $("confirmPin").value = "";
  $("pinStatus").textContent =
    "PIN सेट झाला. हा PIN फक्त या मोबाईलच्या browser साठी आहे.";
}
function lockApp() {
  const gate = pinOverlay();
  gate.style.display = "flex";
  $("gatePin").value = "";
  $("gateError").textContent = "";
  $("gatePin").focus();
}
async function unlockApp() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(PIN_KEY) || "null");
  } catch {}
  if (!saved) {
    $("gateError").textContent =
      "PIN सेट केलेला नाही. Settings मध्ये जाऊन PIN सेट करा.";
    return;
  }
  const got = await derivePin($("gatePin").value, saved.salt);
  if (got === saved.hash) {
    $("pinGate").style.display = "none";
    sessionStorage.setItem("aaisaheb-unlocked", "1");
  } else {
    $("gateError").textContent = "PIN चुकीचा आहे.";
    $("gatePin").value = "";
  }
}
$("savePin").onclick = setPin;
$("lockNow").onclick = lockApp;
if (
  localStorage.getItem(PIN_KEY) &&
  sessionStorage.getItem("aaisaheb-unlocked") !== "1"
)
  lockApp();
$("printSize").value = localStorage.getItem(PRINT_KEY) || "a4";
$("savePrint").onclick = () => {
  localStorage.setItem(PRINT_KEY, $("printSize").value);
  alert("Print size सेव्ह झाला. पुढील print मध्ये लागू होईल.");
};
