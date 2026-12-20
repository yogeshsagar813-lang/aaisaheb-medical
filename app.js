const $=id=>document.getElementById(id);const JS_BUILD='0.12.48';if($('jsBuildVersion'))$('jsBuildVersion').textContent=JS_BUILD;const KEY='aaisaheb-medical-v01';const EMPTY_DB=()=>({medicines:[],stockItems:[],suppliers:[],purchases:[],bills:[],batches:[],supplierPayments:[]});let db;let storageCorrupt=false;try{db=JSON.parse(localStorage.getItem(KEY)||'null')||EMPTY_DB()}catch{storageCorrupt=true;db=EMPTY_DB();alert('जुना डेटा वाचताना अडचण आली. सुरक्षिततेसाठी नवीन रिकामा डेटा जुन्या डेटावर सेव्ह केला जाणार नाही. आधी उपलब्ध Backup तपासा.')}const save=()=>{if(storageCorrupt){alert('जुना डेटा वाचता आला नाही. सुरक्षिततेसाठी सेव्हिंग थांबवले आहे. आधी Backup तपासा.');return false}try{localStorage.setItem(KEY,JSON.stringify(db));window.dispatchEvent(new CustomEvent('aaisaheb-local-save'));return true}catch(err){alert('डेटा सेव्ह झाला नाही. मोबाईलमध्ये जागा कमी असू शकते. लगेच Backup डाउनलोड करून जागा मोकळी करा.');return false}};const money=n=>'₹'+Number(n||0).toFixed(2);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function openPage(page){document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('active',x.dataset.page===page));document.querySelectorAll('.page').forEach(x=>x.classList.toggle('hidden',x.id!==page));render();window.scrollTo({top:0,behavior:'smooth'})}
$('tabs').addEventListener('click',e=>{let b=e.target.closest('button[data-page]');if(!b)return;openPage(b.dataset.page)});
document.addEventListener('click',e=>{const tile=e.target.closest('[data-open-page]');if(tile)openPage(tile.dataset.openPage)});
function ensureBatches(){if(!Array.isArray(db.batches))db.batches=[];for(const m of db.medicines){if(!db.batches.some(b=>b.medicineId===m.id)){const old=+m.stock||0;if(old>0)db.batches.push({id:'legacy-'+(m.id||m.name),medicineId:m.id||m.name,medicine:m.name,batch:m.batch||'Opening stock',expiry:m.expiry||'',qty:old,createdAt:new Date().toISOString(),source:'Opening stock'});m.id=m.id||m.name;}}}ensureBatches();for(const m of db.medicines){if(!m.type)m.type='Human'}if(!Array.isArray(db.stockItems))db.stockItems=db.medicines.map(m=>({...m,id:m.id||m.name,source:'Medicine Master'}));for(const x of db.stockItems){x.id=x.id||x.name;x.units=Math.max(1,+x.units||1);if(!x.type)x.type='Human'}if(!Array.isArray(db.supplierPayments))db.supplierPayments=[];if(!Array.isArray(db.customerPayments))db.customerPayments=[];if(!Array.isArray(db.refillReminders))db.refillReminders=[];
// Link older supplier purchase/payment rows (stored by name) to the current supplier ID.
const supplierByName=new Map((db.suppliers||[]).map(s=>[String(s.name||'').trim().toLowerCase(),String(s.id||s.name||'').trim()]));
for(const p of db.purchases){if(!p.supplierId){const sid=supplierByName.get(String(p.supplier||'').trim().toLowerCase());if(sid)p.supplierId=sid;}}
for(const x of db.supplierPayments){if(!x.supplierId){const sid=supplierByName.get(String(x.supplier||'').trim().toLowerCase());if(sid)x.supplierId=sid;}}
for(const p of db.purchases){if(p&&p.billAttachment)delete p.billAttachment}
save();
function medicineType(m){return String(m&&m.type||'Human').trim().toLowerCase()==='veterinary'?'Veterinary':'Human'}
function options(){const selected=$('pSupplier').value;$('pSupplier').innerHTML='<option value="">Supplier निवडा</option>'+db.suppliers.map((s,i)=>`<option value="${i}">${esc(s.name)} • ${esc(s.mobile||'')}</option>`).join('');if(selected!==''&&db.suppliers[selected])$('pSupplier').value=selected;if($('paySupplier'))$('paySupplier').innerHTML='<option value="">Supplier निवडा</option>'+db.suppliers.map(s=>`<option value="${esc(s.id||s.name)}">${esc(s.name)}</option>`).join('');$('pMed').innerHTML='<option value="">Medicine निवडा</option>'+db.stockItems.map((m,i)=>`<option value="${i}">${esc(m.name)}</option>`).join('');if($('stockAddMed'))$('stockAddMed').innerHTML='<option value="">Medicine निवडा</option>'+db.stockItems.map((m,i)=>`<option value="${i}">${esc(m.name)}</option>`).join('') }
function render(){options();$('medList').innerHTML=db.medicines.map((m,i)=>`<div class="medicine-result med-master-row"><strong>${esc(m.name)}</strong><div class="composition">Composition: ${esc(m.salt||'नोंद उपलब्ध नाही')}</div><div class="muted">Company: ${esc(m.company||'—')} • प्रकार: ${esc(medicineType(m))} • ${money(m.sell)} / strip • Stock ${db.batches.filter(b=>b.medicineId===(m.id||m.name)).reduce((a,b)=>a+(+b.qty||0),0)} pack</div><div class="actions"><button class="secondary" onclick="toggleMedType(${i})">प्रकार बदला</button><button class="danger" onclick="delMed(${i})">Delete</button></div></div>`).join('')||'<p class="muted">औषध नोंद नाही.</p>';$('stockList').innerHTML='<table class="list"><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock (packs)</th></tr>'+db.batches.map(b=>`<tr><td>${esc(b.medicine)}</td><td>${esc(b.batch)}</td><td>${esc(b.expiry)}</td><td>${b.qty||0}</td></tr>`).join('')+'</table>';$('supplierList').innerHTML=db.suppliers.map(s=>`<div class="medicine-result" style="display:flex;gap:10px;align-items:center">${s.photo?`<img src="${s.photo}" alt="Supplier photo" style="width:64px;height:64px;object-fit:cover;border-radius:9px">`:''}<div><b>${esc(s.name)}</b><div class="muted">${esc(s.mobile||'')} • GST: ${esc(s.gst||'—')} • DL: ${esc(s.drug||'—')}</div><div class="muted">${esc(s.address||'')}</div></div></div>`).join('')||'<p class="muted">Supplier नोंद नाही.</p>';if($('supplierLedger'))renderSupplierLedger();$('billList').innerHTML=db.bills.slice().reverse().map(b=>`<div class="panel"><b>${esc(b.no)} — ${esc(b.customer)}</b><div class="muted">${esc(b.date)} • ${esc(b.type)}</div><div class="right">${money(b.total)} • बाकी ${money(b.due||0)}</div><button class="secondary" onclick="printBill('${b.id}')">Print</button></div>`).join('')||'<p class="muted">बिल उपलब्ध नाही.</p>';if($('homeMedicineSearch'))renderHomeMedicineSearch();if($('stockInsights'))renderStockInsights()}
window.toggleMedType=i=>{const m=db.medicines[i];if(!m)return;const next=medicineType(m)==='Human'?'Veterinary':'Human';if(!confirm(`${m.name} चा प्रकार ${next} करायचा?`))return;m.type=next;save();render()};window.delMed=i=>{if(confirm('औषध delete करायचे?')){db.medicines.splice(i,1);save();render()}};
$('saveMed').onclick=()=>{let name=$('mName').value.trim();if(!name)return alert('औषधाचे नाव भरा');if(db.medicines.some(m=>m.name.toLowerCase()===name.toLowerCase()))return alert('हे औषध आधीच सेव्ह आहे.');let med={id:'med-'+Date.now(),name,type:$('mType').value,company:$('mCompany').value,salt:$('mSalt').value,batch:$('mBatch').value,expiry:$('mExpiry').value,units:Math.max(1,+$('mUnits').value||1),buy:+$('mBuy').value||0,sell:+$('mSell').value||0,stock:0,schedule:$('mSchedule').value};db.medicines.push(med);let opening=+$('mStock').value||0;if(opening>0)db.batches.push({id:'batch-'+Date.now(),medicineId:med.id,medicine:med.name,batch:med.batch||'Opening stock',expiry:med.expiry,qty:opening,createdAt:new Date().toISOString(),source:'Opening stock'});save();['mName','mCompany','mSalt','mBatch','mExpiry','mBuy','mSell','mStock'].forEach(id=>$(id).value='');render();alert('औषध सेव्ह झाले')};
function createSupplierRecord(name,mobile,drug,address,gst,contact='',fssai='',photo=''){name=String(name||'').trim();mobile=String(mobile||'').trim();if(!name){alert('Supplier चे नाव भरा.');return null}if(!String(drug||'').trim()){alert('Supplier Drug Licence No. भरा.');return null}if(db.suppliers.some(s=>String(s.name||'').trim().toLowerCase()===name.toLowerCase()||(mobile&&String(s.mobile||'').replace(/\D/g,'')===mobile.replace(/\D/g,'')))){alert('हा Supplier आधीच सेव्ह आहे. Search मधून निवडा.');return null}return {id:'sup-'+Date.now()+'-'+Math.random().toString(16).slice(2),name,mobile,drug:drug||'',address:address||'',gst:gst||'',contact:contact||'',fssai:fssai||'',photo:photo||''}}
function readSupplierPhoto(file){return new Promise((resolve,reject)=>{if(!file){resolve('');return}if(!file.type.startsWith('image/')){reject(new Error('फक्त फोटो निवडा.'));return}if(file.size>5*1024*1024){reject(new Error('फोटो 5 MB पेक्षा लहान निवडा.'));return}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('फोटो वाचता आला नाही.'));reader.readAsDataURL(file)})}
function selectedSupplierPhoto(cameraId,galleryId){return $(cameraId)?.files?.[0]||$(galleryId)?.files?.[0]||null}
['sPhotoCamera','sPhotoGallery'].forEach(id=>$(id)?.addEventListener('change',()=>{$('sPhotoName').textContent=$(id).files[0]?.name||'फोटो निवडलेला नाही'}));
['pNewSupplierPhotoCamera','pNewSupplierPhotoGallery'].forEach(id=>$(id)?.addEventListener('change',()=>{$('pNewSupplierPhotoName').textContent=$(id).files[0]?.name||'फोटो निवडलेला नाही'}));
$('saveSupplier').onclick=async()=>{let photo='';try{photo=await readSupplierPhoto(selectedSupplierPhoto('sPhotoCamera','sPhotoGallery'))}catch(e){return alert(e.message)}const s=createSupplierRecord($('sName').value,$('sMobile').value,$('sDrug').value,$('sAddress').value,$('sGst').value,$('sContact').value,$('sFssai').value,photo);if(!s)return;db.suppliers.push(s);if(!save()){db.suppliers.pop();return}['sName','sDrug','sMobile','sAddress','sGst','sContact','sFssai'].forEach(id=>$(id).value='');['sPhotoCamera','sPhotoGallery'].forEach(id=>$(id).value='');$('sPhotoName').textContent='फोटो निवडलेला नाही';render();alert('Supplier सेव्ह झाला.')};
$('pSupplierSearch')?.addEventListener('input',()=>{const q=$('pSupplierSearch').value.trim().toLowerCase(),sel=$('pSupplier'),matches=db.suppliers.map((s,i)=>({s,i})).filter(x=>(x.s.name+' '+(x.s.mobile||'')+' '+(x.s.drug||'')).toLowerCase().includes(q));sel.innerHTML='<option value="">Supplier निवडा</option>'+matches.map(x=>`<option value="${x.i}">${esc(x.s.name)} • ${esc(x.s.mobile||'')}</option>`).join('');if(matches.length===1)sel.value=String(matches[0].i)});
$('pShowNewSupplier')?.addEventListener('click',()=>$('pQuickSupplier').classList.toggle('hidden'));
$('pQuickSupplierSave')?.addEventListener('click',async()=>{let photo='';try{photo=await readSupplierPhoto(selectedSupplierPhoto('pNewSupplierPhotoCamera','pNewSupplierPhotoGallery'))}catch(e){return alert(e.message)}const s=createSupplierRecord($('pNewSupplierName').value,$('pNewSupplierMobile').value,$('pNewSupplierDrug').value,$('pNewSupplierAddress').value,$('pNewSupplierGst').value,'','',photo);if(!s)return;db.suppliers.push(s);if(!save()){db.suppliers.pop();return}options();$('pSupplier').value=String(db.suppliers.length-1);$('pSupplierSearch').value=s.name;$('pQuickSupplier').classList.add('hidden');['pNewSupplierName','pNewSupplierMobile','pNewSupplierDrug','pNewSupplierAddress','pNewSupplierGst'].forEach(id=>$(id).value='');['pNewSupplierPhotoCamera','pNewSupplierPhotoGallery'].forEach(id=>$(id).value='');$('pNewSupplierPhotoName').textContent='फोटो निवडलेला नाही';alert('Supplier सेव्ह झाला आणि Purchase मध्ये निवडला.')});
$('pMed').onchange=()=>{let m=db.stockItems[+$('pMed').value];if(m){$('pRate').value=m.buy;$('pBatch').value=m.batch;$('pExpiry').value=m.expiry;$('pH1').value=m.scheduleH1===true?'yes':'no'}};
let purchaseDraftRows=[];
function purchaseFile(){return $('pBillPhoto')?.files?.[0]||$('pBillPdf')?.files?.[0]||null}
function normalizeOcrText(t){return String(t||'').replace(/\r/g,'').replace(/[|]/g,' ').replace(/[ \t]+/g,' ').split('\n').map(x=>x.trim()).filter(Boolean)}
function parseInvoiceDate(t){
 const m=String(t||'').match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/);if(!m)return '';
 let a=+m[1],b=+m[2],y=+m[3],day,month;
 if(a>12&&b<=12){day=a;month=b}else if(b>12&&a<=12){month=a;day=b}else{day=a;month=b}
 if(month<1||month>12||day<1||day>31)return '';
 const d=new Date(Date.UTC(y,month-1,day));if(d.getUTCFullYear()!==y||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return '';
 return y+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0')
}
function matchMedicineInLine(line){const z=String(line).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();let best=null;for(const m of [...db.stockItems,...db.medicines]){const n=String(m.name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(n.length>2&&z.includes(n)&&(!best||n.length>best.n.length))best={m,n}}return best?.m||null}
function normalizeOcrPack(v){
 let p=String(v||'').trim().replace(/[|]/g,' ').replace(/\s+/g,' '),c=p.replace(/\s+/g,'').toUpperCase();
 let m=c.match(/^(\d+(?:\.\d+)?)(TAB|CAP)(?:\(\d*\)?)?$/);if(m)return m[1]+' '+m[2];
 m=c.match(/^(\d+(?:\.\d+)?)(ML|M|GM|G|KG|LTR|LIT|LI|L)$/);if(m)return m[1]+' '+({M:'ML',G:'GM',L:'LTR',LI:'LTR',LIT:'LTR'}[m[2]]||m[2]);
 return p;
}
function extractOcrCompany(name,knownCompany=''){
 const source=String(name||'').trim();
 if(knownCompany)return {company:String(knownCompany).trim(),name:source};
 const rules=[
  [/\b(BOEHRINGER\s+INGELHEIM|BOEHRINGER)\b/i,'Boehringer Ingelheim'],
  [/\b(INDIAN\s+IMMUNOLOGICALS|IIL)\b/i,'Indian Immunologicals'],
  [/\b(INTAS)\b/i,'Intas'],
  [/\b(VIRBAC)\b/i,'Virbac'],
  [/\b(ZOETIS)\b/i,'Zoetis'],
  [/\b(MSD\s+ANIMAL\s+HEALTH|MSD)\b/i,'MSD Animal Health'],
  [/\b(ELANCO)\b/i,'Elanco'],
  [/\b(BAYER)\b/i,'Bayer'],
  [/\b( HESTER\b|^HESTER\b)/i,'Hester Biosciences'],
  [/\b(VENKYS)\b/i,'Venky’s'],
  [/\b(ZYDUS)\b/i,'Zydus'],
  [/\b(HIMALAYA)\b/i,'Himalaya'],
  [/\b(AYURVET)\b/i,'Ayurvet'],
  [/\b(ALIVIRA)\b/i,'Alivira'],
  [/\b(SEQ(U|UE)ENT)\b/i,'SeQuent'],
  [/\b(INDOVAX)\b/i,'Indovax'],
  [/\b(BIOVET)\b/i,'Biovet']
 ];
 for(const [re,company] of rules){const match=source.match(re);if(match){const cleaned=source.replace(match[0],' ').replace(/\s+/g,' ').trim();return {company,name:cleaned||source}}}
 return {company:'',name:source};
}
function ocrNameSimilarity(a,b){
 const clean=x=>new Set(String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').split(/\s+/).filter(t=>t.length>1));
 const aa=clean(a),bb=clean(b);if(!aa.size||!bb.size)return 0;
 let common=0;for(const t of aa)if(bb.has(t))common++;
 return common/(aa.size+bb.size-common);
}
function ocrWordsToLines(words){
 if(!Array.isArray(words)||!words.length)return '';
 const a=words.filter(w=>String(w.text||'').trim()&&w.bbox&&Number.isFinite(w.bbox.y0)&&Number.isFinite(w.bbox.y1)).map(w=>({text:String(w.text).trim(),x:w.bbox.x0,y:(w.bbox.y0+w.bbox.y1)/2,h:w.bbox.y1-w.bbox.y0})).filter(w=>/[A-Za-z0-9]/.test(w.text)).sort((x,y)=>x.y-y.y||x.x-y.x);
 const hs=a.map(x=>x.h).filter(x=>x>=5&&x<=180).sort((x,y)=>x-y),tol=Math.max(3,Math.min(16,(hs[Math.floor(hs.length/2)]||16)*.32)),rows=[];
 for(const x of a){let best=null,dist=Infinity;for(const r of rows){const d=Math.abs(r.y-x.y);if(d<=tol&&d<dist){best=r;dist=d}}if(!best){rows.push({items:[x],y:x.y});continue}best.items.push(x);best.y=best.items.map(x=>x.y).sort((a,b)=>a-b)[Math.floor(best.items.length/2)]}
 return rows.sort((a,b)=>a.y-b.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(x=>x.text).join(' ')).join('\n');
}
function ocrBlockLines(data){
 const out=[];for(const b of data?.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){const t=String(l.text||'').trim(),bb=l.bbox;if(t&&bb&&Number.isFinite(bb.y0)&&Number.isFinite(bb.y1))out.push({text:t,cy:(bb.y0+bb.y1)/2,top:bb.y0,bottom:bb.y1,left:Number.isFinite(bb.x0)?bb.x0:0,right:Number.isFinite(bb.x1)?bb.x1:0,height:bb.y1-bb.y0})}
 return out.sort((a,b)=>a.cy-b.cy);
}
function ocrTableHeaderBand(data){
 const lines=ocrBlockLines(data),groups=[],tol=20;
 for(const line of lines){const last=groups[groups.length-1];if(last&&Math.abs(last.cy-line.cy)<=tol){last.lines.push(line);last.cy=last.lines.reduce((n,x)=>n+x.cy,0)/last.lines.length;last.top=Math.min(last.top,line.top);last.bottom=Math.max(last.bottom,line.bottom)}else groups.push({cy:line.cy,top:line.top,bottom:line.bottom,lines:[line]})}
 let best=null,score=0;const keys=[/HSN|SR\.?/i,/MFG|MFR/i,/PRODUCT|PARTICULAR|DESCRIPTION|ITEM|NAME/i,/PACK|PKG|PIG/i,/BATCH|BATEN|BANH|BACH/i,/EXP|EXPIRY/i,/MRP/i,/QTY|QUANTITY|FREE|EREE|FRE|TY/i,/PTR|RATE|FATE/i,/VALUE|AMOUNT/i];
 for(const g of groups){const t=g.lines.map(x=>x.text).join(' '),n=keys.filter(re=>re.test(t)).length;if(n>score&&n>=4&&/(PRODUCT|PARTICULAR|DESCRIPTION|ITEM|NAME)/i.test(t)&&/(MRP|QTY|QUANTITY|FREE|PTR|RATE|VALUE|AMOUNT)/i.test(t)){best=g;score=n}}
 return best?{top:best.top,bottom:best.bottom,cy:(best.top+best.bottom)/2}:null;
}
function ocrTableHeaderY(data){const b=ocrTableHeaderBand(data);return b?Math.max(0,Math.floor(b.top-3)):null;}
function ocrTableBodyRows(data){
 const lines=ocrBlockLines(data),band=ocrTableHeaderBand(data);
 if(!band||!lines.length)return {header:'',rows:[]};
 const headerLines=lines.filter(x=>x.cy>=band.top-10&&x.cy<=band.bottom+12);
 const header=headerLines.slice().sort((a,b)=>a.left-b.left).map(x=>x.text).join(' ').replace(/\s+/g,' ').trim();
 const footerRe=/grand\s*total|sub\s*total|goods\s*value|taxable|\b(?:cgst|sgst|igst)\b|\bifsc\b|bank\s*(?:name|details)?|a\s*\/\s*c\s*(?:no|number)|account\s*(?:no|number)|terms\s*(?:and|&)\s*conditions|amount\s*in\s*words|cash\s*discount|net\s*(?:invoice|amount)|drug\s*licen[cs]e|state\s*code|\bfssai\b|round\s*off|total\s*(?:amount|invoice|tax|goods)|party\s*bal|subject\s*to|jurisdiction|gross\s*-/i;
 const body=lines.filter(x=>x.cy>band.bottom+3);
 const footer=body.find(x=>footerRe.test(x.text));
 const endY=footer?footer.top-2:Infinity;
 const tableLines=body.filter(x=>x.cy<endY);
 const anchors=[];
 for(const line of tableLines){
  const t=String(line.text||'').trim();
  if(!/[A-Za-z]{2}/.test(t)||t.length>180)continue;
  if(!anchors.some(a=>Math.abs(a.cy-line.cy)<12))anchors.push({cy:line.cy,line});
 }
 anchors.sort((a,b)=>a.cy-b.cy);
 if(!anchors.length)return {header,rows:[]};
 const gaps=[];
 for(let i=1;i<anchors.length;i++){const d=anchors[i].cy-anchors[i-1].cy;if(d>12&&d<Math.min(220,Math.max(80,lines[lines.length-1].cy*.25)))gaps.push(d)}
 gaps.sort((a,b)=>a-b);
 const pitch=gaps.length?gaps[Math.floor(gaps.length/2)]:32;
 const tolerance=Math.max(10,Math.min(22,pitch*.42));
 const rows=[];
 for(const anchor of anchors){
  const near=tableLines.filter(x=>Math.abs(x.cy-anchor.cy)<=tolerance).sort((a,b)=>a.left-b.left);
  const parts=[];
  for(const x of near){const t=String(x.text||'').trim();if(t&&!parts.includes(t))parts.push(t)}
  const line=parts.join(' ').replace(/\s+/g,' ').trim();
  if(!/[A-Za-z]{2}/.test(line)||line.length>320)continue;
  const tokens=line.split(/\s+/).map(ocrCleanToken).filter(Boolean);
  const expiryCount=tokens.filter(token=>ocrExpiryToken(token)).length;
  if(expiryCount>1)continue;
  rows.push(line);
 }
 const unique=[];
 for(const row of rows){if(!unique.some(x=>ocrNameSimilarity(x,row)>.96))unique.push(row)}
 return {header,rows:unique};
}

async function ocrReadColumnRows(canvas,data,worker,pageLabel,passes,rawSections,layout){
 const words=[],addWord=w=>{const b=w?.bbox,t=String(w?.text||'').trim();if(!t||!b||![b.x0,b.x1,b.y0,b.y1].every(Number.isFinite))return;words.push({text:t,bbox:b,cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2})};
 for(const w of (data?.words||[]))addWord(w);
 if(words.length<20)for(const b of (data?.blocks||[]))for(const p of (b.paragraphs||[]))for(const l of (p.lines||[]))for(const w of (l.words||[]))addWord(w);
 if(words.length<20)return 0;
 const band=ocrTableHeaderBand(data);if(!band)return 0;
 const headerWords=words.filter(w=>w.cy>=band.top-12&&w.cy<=band.bottom+18);if(headerWords.length<6)return 0;
 const alpha=w=>String(w.text||'').toUpperCase().replace(/[^A-Z]/g,'');
 const hits=re=>headerWords.filter(w=>re.test(alpha(w))&&alpha(w).length>0).sort((a,b)=>a.cx-b.cx);
 const center=arr=>arr.length?{cx:(Math.min(...arr.map(w=>w.bbox.x0))+Math.max(...arr.map(w=>w.bbox.x1)))/2}:null,cols={};
 const direct=[['company',/^(?:MFG|MFR|MEG|MIR)$/],['gst',/^GST$/],['product',/(?:PRODUCT|PARTICULAR|DESCRIPTION|ITEM|NAME)/],['pack',/^(?:PACK|PKG|PIG)$/],['batch',/^(?:BATCH|BATEN|BANH|BACH)$/],['expiry',/^(?:EXP|EXPI|EXPIRY)$/],['mrp',/^MRP$/],['qty',/^(?:QTY|QUANTITY|ARY|OTY|TY)$/],['free',/^(?:FREE|EREE|FRE)$/],['rate',/^(?:PTR|PRE|RATE|FATE)$/],['amount',/^(?:AMOUNT|VALUE|VALU)$/],['disc',/^(?:DISC|DISCOUNT|DIET)$/]];
 for(const [k,re] of direct){const v=hits(re);if(v.length)cols[k]=center(v)}
 if(cols.batch&&cols.free){const missing=['expiry','mrp','qty'].filter(k=>!cols[k]);if(missing.length){const bw=headerWords.filter(w=>w.cx>cols.batch.cx+3&&w.cx<cols.free.cx-3&&!Object.values(cols).some(c=>Math.abs(c.cx-w.cx)<8)&&alpha(w).length>=1).sort((x,y)=>x.cx-y.cx);for(let i=0;i<Math.min(missing.length,bw.length);i++)cols[missing[i]]={cx:bw[i].cx}}}
 if(!cols.rate&&cols.free&&cols.amount){const bw=headerWords.filter(w=>w.cx>cols.free.cx+3&&w.cx<cols.amount.cx-3&&alpha(w).length>=2).sort((x,y)=>x.cx-y.cx);if(bw.length)cols.rate={cx:bw[bw.length-1].cx}}
 if(!cols.gst&&cols.amount){const r=headerWords.filter(w=>w.cx>cols.amount.cx+5&&/^\d{1,2}$/.test(String(w.text||'').trim())).sort((x,y)=>y.cx-x.cx);if(r.length)cols.gst={cx:r[0].cx}}
 const required=['product','pack','batch','expiry','mrp','qty','rate','amount'];if(!required.every(k=>cols[k]))return 0;
 const found=Object.entries(cols).map(([key,v])=>({key,cx:v.cx})).sort((x,y)=>x.cx-y.cx),bodyStart=band.cy+(band.bottom-band.top)*.25;
 const lines=ocrBlockLines(data).filter(x=>x.cy>bodyStart&&x.cy<canvas.height-5),heights=lines.map(x=>x.height||14).filter(x=>x>2&&x<100).sort((x,y)=>x-y),tol=Math.max(9,Math.min(20,(heights[Math.floor(heights.length/2)]||16)*.28)),groups=[];
 for(const line of lines){const last=groups[groups.length-1];if(last&&Math.abs(line.cy-last.cy)<=tol){last.lines.push(line);last.cy=last.lines.reduce((n,x)=>n+x.cy,0)/last.lines.length;last.top=Math.min(last.top,line.top);last.bottom=Math.max(last.bottom,line.bottom)}else groups.push({cy:line.cy,top:line.top,bottom:line.bottom,lines:[line]})}
 const rows=groups.filter(g=>/[A-Za-z]{2}/.test(g.lines.map(x=>x.text).join(' '))&&/\d/.test(g.lines.map(x=>x.text).join(' ')));if(rows.length<2)return 0;
 const gaps=[];for(let i=1;i<rows.length;i++){const d=rows[i].cy-rows[i-1].cy;if(d>8&&d<Math.min(180,canvas.height*.2))gaps.push(d)}gaps.sort((x,y)=>x-y);const pitch=gaps.length?gaps[Math.floor(gaps.length/2)]:24,matchTol=Math.max(12,Math.min(30,pitch*.52)),top=Math.max(0,Math.floor(band.top-4)),scale=Math.min(4,2800/Math.max(1,canvas.height-top)),cells={};
 for(let i=0;i<found.length;i++){const f=found[i],left=Math.max(0,Math.floor(i===0?0:(found[i-1].cx+f.cx)/2)),right=Math.min(canvas.width,Math.ceil(i===found.length-1?canvas.width:(f.cx+found[i+1].cx)/2));if(right-left<5)continue;const c=document.createElement('canvas');c.width=Math.max(1,Math.round((right-left)*scale));c.height=Math.max(1,Math.round((canvas.height-top)*scale));const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;try{ctx.filter='grayscale(1) contrast(1.18)'}catch(e){}ctx.drawImage(canvas,left,top,right-left,canvas.height-top,0,0,c.width,c.height);await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});const read=await worker.recognize(c,{}, {blocks:true}),cellLines=ocrBlockLines(read?.data||{});cells[f.key]=cellLines.map(x=>({cy:top+x.cy/scale,text:String(x.text||'').trim()})).filter(x=>x.text&&x.cy>bodyStart-8)}
 const cell=(k,cy)=>(cells[k]||[]).filter(x=>Math.abs(x.cy-cy)<=matchTol).map(x=>x.text).join(' ').replace(/[|]+/g,' ').replace(/\s+/g,' ').trim(),synthetic=[];
 for(const row of rows){const c={};for(const f of found)c[f.key]=cell(f.key,row.cy);const product=c.product||row.lines.map(x=>x.text).join(' ').trim(),batch=String(c.batch||'').replace(/\s+/g,''),expiry=String(c.expiry||'').replace(/\s+/g,'');if(!product||!batch||!expiry)continue;const company=c.company||'',gst=c.gst||'',pack=c.pack||'',mrp=c.mrp||'',qty=c.qty||'',free=c.free||'0',rate=c.rate||'',amount=c.amount||'',disc=c.disc||'0';const line=layout==='QTY_FIRST'?[company,gst,product,pack,batch,expiry,qty,free,mrp,rate,amount].filter(Boolean).join(' '):[company,product,pack,batch,expiry,mrp,qty,free,rate,amount,disc,gst].filter((v,i)=>v!==''||i===7||i===10).join(' ');if(line.length>20)synthetic.push(line)}
 if(synthetic.length){const label=pageLabel+' Column Table PSM6';passes.push({label,text:synthetic.join('\n')});rawSections.push('['+label+']\n'+synthetic.join('\n'))}
 return synthetic.length;
}
async function ocrReadRowCrops(canvas,data,worker,pageLabel,passes,rawSections){
 const lines=ocrBlockLines(data),headerBand=ocrTableHeaderBand(data),header=headerBand?headerBand.cy+(headerBand.bottom-headerBand.top)*.25:ocrTableHeaderY(data),ignored=/contact|mail|gstin|invoice|bill time|bank|gross|net|taxable|goods\s*value|discount|terms|fda|due date|phone|address|cash|total|party\s*bal|gst\s*%|sgst|cgst/i;
 let rows=lines.filter(x=>x.text.length>=8&&/[A-Za-z]{2}/.test(x.text)&&/\d/.test(x.text)&&!ignored.test(x.text));
 if(header!==null)rows=rows.filter(x=>x.cy>header+4&&x.cy<canvas.height-8);
 if(rows.length<2)return 0;
 const gaps=[];for(let i=1;i<rows.length;i++){const d=rows[i].cy-rows[i-1].cy;if(d>=7&&d<=Math.min(180,canvas.height*.2))gaps.push(d)}
 if(!gaps.length)return 0;
 gaps.sort((x,y)=>x-y);
 const pitch=gaps[Math.floor(gaps.length/2)],groupTolerance=Math.max(14,Math.min(34,pitch*.72)),grouped=[];
 for(const line of rows){
  const last=grouped[grouped.length-1];
  if(last&&Math.abs(line.cy-last.cy)<=groupTolerance){
   last.lines.push(line);last.cy=last.lines.reduce((n,x)=>n+x.cy,0)/last.lines.length;
   last.top=Math.min(last.top,line.top);last.bottom=Math.max(last.bottom,line.bottom);
  }else grouped.push({cy:line.cy,top:line.top,bottom:line.bottom,lines:[line]});
 }
 // Some suppliers' first item row touches the header and is missed by the full-page pass.
 // Infer one preceding row only when the first detected row is nearly two pitches below it.
 if(header!==null&&grouped.length){
  const inferred=grouped[0].cy-pitch;
  if(inferred>header+4&&grouped[0].cy-header>pitch*.9)grouped.unshift({cy:inferred,top:inferred,bottom:inferred,lines:[]});
 }
 const scale=Math.min(2.8,4200/canvas.width),width=Math.max(1,Math.round(canvas.width*scale));
 // OCR line boxes can span multiple table rows. Use the row centre and measured pitch.
 const pad=Math.max(10,Math.min(42,pitch*.48));
 let count=0;
 for(const row of grouped.slice(0,45)){
  const y=Math.max(0,Math.floor(row.cy-pad)),bottom=Math.min(canvas.height,Math.ceil(row.cy+pad));
  if(bottom-y<12)continue;
  const crop=document.createElement('canvas');crop.width=width;crop.height=Math.max(1,Math.round((bottom-y)*scale));
  const ctx=crop.getContext('2d');ctx.imageSmoothingEnabled=true;try{ctx.filter='grayscale(1) contrast(1.2)'}catch(e){}
  ctx.drawImage(canvas,0,y,canvas.width,bottom-y,0,0,crop.width,crop.height);
  await worker.setParameters({tessedit_pageseg_mode:'4',preserve_interword_spaces:'1'});
  const p4=await worker.recognize(crop),t4=String(p4?.data?.text||'').trim();
  if(t4){const label=pageLabel+' Row Crop PSM4 '+(++count);passes.push({label,text:t4});rawSections.push('['+label+']\n'+t4)}
  await worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});
  const p11=await worker.recognize(crop),t11=String(p11?.data?.text||'').trim();
  if(t11){const label=pageLabel+' Row Crop PSM11 '+count;passes.push({label,text:t11});rawSections.push('['+label+']\n'+t11)}
  await worker.setParameters({tessedit_pageseg_mode:'7',preserve_interword_spaces:'1'});
  const p7=await worker.recognize(crop),t7=String(p7?.data?.text||'').trim();
  if(t7){const label=pageLabel+' Row Crop PSM7 '+count;passes.push({label,text:t7});rawSections.push('['+label+']\n'+t7)}
 }
 return count;
}
function ocrTokenSimilarity(a,b){
 const x=String(a||'').toUpperCase().replace(/[^A-Z0-9]/g,''),y=String(b||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!x||!y)return 0;
 let p=Array.from({length:y.length+1},(_,i)=>i);for(let i=1;i<=x.length;i++){const n=[i];for(let j=1;j<=y.length;j++)n[j]=Math.min(n[j-1]+1,p[j]+1,p[j-1]+(x[i-1]===y[j-1]?0:1));p=n}return 1-p[y.length]/Math.max(x.length,y.length);
}
function ocrBatchKey(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function detectOcrNumberLayout(text){
 const ls=normalizeOcrText(text),u=ls.join(' ').toUpperCase();
 const q=u.search(/\b(?:QTY|QUANTITY|ARY|OTY|QTY\.)\b/),f=u.search(/\b(?:FREE|EREE|FRE)\b/),m=u.search(/\bMRP\b/);
 const first=[q,f].filter(x=>x>=0).sort((x,y)=>x-y)[0]??-1;
 return first>=0&&m>=0?(first<m?'QTY_FIRST':'MRP_FIRST'):'MRP_FIRST';
}
function ocrPageNumberLayout(group){
 const rank=p=>{const l=String(p.label||'');if(/Row Crop|Column Table|स्थानानुसार|Sparse/i.test(l))return 99;if(/Full Page/i.test(l))return 0;if(/Header Table PSM6/i.test(l))return 1;if(/Table Crop PSM6/i.test(l))return 2;if(/Focus Table PSM4|Header Table PSM4/i.test(l))return 3;return 4};
 const passes=[...(group||[])].sort((x,y)=>rank(x)-rank(y));
 for(const pass of passes){
  const lines=normalizeOcrText(pass.text||'');
  for(let i=0;i<lines.length;i++)for(let n=1;n<=3&&i+n<=lines.length;n++){
   const candidate=lines.slice(i,i+n).join(' '),u=candidate.toUpperCase();
   const hasMrp=/\bMRP\b/.test(u),hasOrder=/\b(?:QTY|QUANTITY|ARY|OTY|FREE|EREE|FRE)\b/.test(u);
   const headerLike=/\b(?:PRODUCT|NAME|PARTICULAR|DESCRIPTION|HSN|BATCH|EXP)\b/.test(u);
   if(hasMrp&&hasOrder&&headerLike)return detectOcrNumberLayout(candidate);
  }
 }
 return 'MRP_FIRST';
}
function ocrCleanToken(v){return String(v||'').replace(/^[^A-Za-z0-9]+/,'').replace(/[.,;:]+$/,'').replace(/[^A-Za-z0-9.+/*-]+$/,'').trim()}
function ocrExpiryToken(v){
 let t=ocrCleanToken(v).replace(/^O(?=\d{1,2}[\/-]|\d{3}$)/i,'0').replace(/^[Il](?=\d[\/-]|\d{3}$)/,'1');
 const z=t.match(/^1(0[1-9]|1[0-2])[\/-](20\d{2}|\d{2})$/);if(z)t=t.slice(1);
 let m=t.match(/^(0?[1-9]|1[0-2])[\/-](20\d{2}|\d{2})$/);
 if(m)return {value:m[1].padStart(2,'0')+'/'+(m[2].length===2?'20'+m[2]:m[2]),year:+(m[2].length===2?'20'+m[2]:m[2])};
 m=t.match(/^(0[1-9]|1[0-2])(2\d)$/);if(m)return {value:m[1]+'/20'+m[2],year:2000+ +m[2]};return null;
}
function ocrPackAt(ts,lim){
 const u='(?:S?ML|M|GM|G|KG|LTR|LIT|LI|L|S?TAB|S?CAP|BO|B0)';
 for(let i=lim-1;i>=0;i--){let t=String(ts[i]||'').trim().replace(/^[^A-Za-z0-9]+/,'').replace(/[|,;:]+$/,'').toUpperCase();
  if(/^1S(?:TAB|CAP)(?:\(\d*\)?)?$/.test(t))t=t.replace(/^1S/,'15');
  if(new RegExp('^\\d+(?:\\.\\d+)?'+u+'(?:\\(\\d*\\)?)?$').test(t))return {index:i,count:1,value:normalizeOcrPack(t.replace(/\(.*$/,''))};
  if(/^\d+\*\d+$/.test(t))return {index:i,count:1,value:t};
  if(i>0&&/^(?:ML|M|GM|G|KG|LTR|LIT|LI|L|TAB|CAP|BO|B0)$/i.test(t)&&/^\d+(?:\.\d+)?$/.test(ocrCleanToken(ts[i-1])))return {index:i-1,count:2,value:normalizeOcrPack(ocrCleanToken(ts[i-1])+' '+t)};
  if(/^\d{1,4}$/.test(t)&&i===lim-1)return {index:i,count:1,value:t};
  if(/^(?:TAB|CAP|AB|BO|B0)$/.test(t))return {index:i,count:1,value:t==='AB'?'TAB':t};
  if(/(?:TAB|CAP)/.test(t)&&t.length<=14)return {index:i,count:1,value:/CAP/.test(t)?'CAP':'TAB'};
 }
 return null;
}
function ocrNumberToken(v){const t=ocrCleanToken(v).replace(/,/g,'');if(!/^\d+(?:\.\d{1,2})?$/.test(t))return null;const n=Number(t);return Number.isFinite(n)?{value:n,raw:t,explicitDecimal:t.includes('.')}:null}
function ocrMapNumbers(values,layout){
 const src=(values||[]).slice(0,7).map(x=>({value:Number(x.value),raw:String(x.raw??x.value),explicitDecimal:!!x.explicitDecimal}));
 const q=layout==='QTY_FIRST',out=[];
 function variants(kind){
  const all=[src.slice()],idx=kind==='FULL'?(q?[2,3,4]:[0,3,4]):kind==='NOFREE'?(q?[1,2,3]:[0,2,3]):(q?[2,3]:[0,3]);
  for(const i of idx){const a=src[i],b=src[i+1];if(!a||!b||a.explicitDecimal||b.explicitDecimal||!/^\d{1,5}$/.test(a.raw)||!/^\d{1,2}$/.test(b.raw))continue;
   const v=src.slice();v[i]={value:Number(a.raw+'.'+b.raw.padStart(2,'0')),raw:a.raw+'.'+b.raw.padStart(2,'0'),explicitDecimal:true};v.splice(i+1,1);all.push(v)}
  return all;
 }
 function add(kind,v){
  let mrp=0,qty=0,free=0,rate=0,amount=0,rr=null,ra=null;
  if(kind==='FULL'){if(v.length<5)return;if(q){qty=v[0].value;free=v[1].value;mrp=v[2].value;rate=v[3].value;amount=v[4].value;rr=v[3];ra=v[4]}else{mrp=v[0].value;qty=v[1].value;free=v[2].value;rate=v[3].value;amount=v[4].value;rr=v[3];ra=v[4]}}
  else if(kind==='NOFREE'){if(v.length<4)return;if(q){qty=v[0].value;mrp=v[1].value;rate=v[2].value;amount=v[3].value;rr=v[2];ra=v[3]}else{mrp=v[0].value;qty=v[1].value;rate=v[2].value;amount=v[3].value;rr=v[2];ra=v[3]}}
  else {if(v.length<4)return;if(q){qty=v[0].value;free=v[1].value;mrp=v[2].value;rate=v[3].value;rr=v[3]}else{mrp=v[0].value;qty=v[1].value;free=v[2].value;rate=v[3].value;rr=v[3]}}
  const qtyOK=qty>0&&qty<=100000&&Number.isInteger(qty),mrpOK=mrp>0&&mrp<1000000,freeOK=Number.isInteger(free)&&free>=0&&(!qtyOK||free<=qty);
  if(!qtyOK||!mrpOK)return;
  if(rate>mrp&&rr&&!rr.explicitDecimal&&rate>=1000&&rate/100<=mrp)rate=rate/100;
  if(amount>mrp*qty*1.15&&ra&&!ra.explicitDecimal&&amount>=1000&&amount/100<=mrp*qty*1.15)amount=amount/100;
  const rateOK=rate>0&&rate<=mrp,amountOK=amount>0&&amount<=mrp*qty*1.15;
  if(!rateOK)rate=0;if(!amountOK)amount=0;
  let score=7+(freeOK?1:-2)+(rateOK?3:0)+(amountOK?1:0);
  if(rateOK&&amountOK){const ratio=amount/(qty*rate);score+=ratio>=.65&&ratio<=1.12?8:-7}else if(rateOK)score++;
  if(kind==='FULL'&&freeOK)score++;
  out.push({score,row:{mrp,qty,free:freeOK?free:0,rate,amount}});
 }
 const kinds=src.length>=5?['FULL','NOFREE','NOAMOUNT']:['NOFREE','NOAMOUNT'];
 for(const k of kinds)for(const v of variants(k))add(k,v);
 if(!out.length)return {mrp:0,qty:0,free:0,rate:0,amount:0};
 out.sort((a,b)=>b.score-a.score);return out[0].row;
}
function ocrFindMfg(ts,codes){
 const alias={EARUS:'CARUS',JNTA:'INTA',NTA:'INTA',MA:'MAN',ANKI:'MANKI',ERT:'ERI',ECU:'BLU',WE:'ME'};
 const expiryIndex=ts.findIndex(t=>ocrExpiryToken(t));
 const batchIndex=expiryIndex>0?expiryIndex-1:ts.length;
 const limit=Math.min(batchIndex,8);
 for(let i=0;i<limit;i++){const t=ocrCleanToken(ts[i]).toUpperCase();if(codes.includes(t))return {index:i,code:t};if(alias[t])return {index:i,code:alias[t]}}
 return {index:-1,code:''};
}function ocrFindBatch(ts,ei,mi){
 if(ei>0){const i=ei-1,prev=ocrCleanToken(ts[i-1]||''),prevPack=/^\d+(?:\.\d+)?(?:S?ML|M|GM|G|KG|LTR|LIT|LI|L|S?TAB|S?CAP|BO|B0)$/i.test(prev);if(i>0&&!prevPack&&/[A-Za-z]/.test(prev)&&/\d/.test(prev)&&/^\d{3,6}$/.test(ocrCleanToken(ts[i]))&&prev.length<=8)return i-1;return i}
 const start=mi>=0?mi+1:3;for(let i=start;i<ts.length;i++)if(/^\d{3,12}$/.test(ocrCleanToken(ts[i])))return i;
 for(let i=ts.length-1;i>=start;i--){const t=ocrCleanToken(ts[i]);if(t.length>=4&&/[A-Za-z]/.test(t)&&/\d/.test(t)&&!/^(?:\d+(?:ML|M|GM|G|KG|TAB|CAP))$/i.test(t))return i}return -1;
}
function ocrFindBatchAfterPack(ts){
 const tokens=(ts||[]).map(ocrCleanToken);
 const valid=t=>!!t&&!ocrExpiryToken(t)&&/^(?=.*[A-Z])(?=.*\d)[A-Z0-9][A-Z0-9/-]{2,17}$/i.test(t);
 for(let i=0;i<tokens.length;i++){
  if(!valid(tokens[i]))continue;
  const pack=ocrPackAt(tokens,i);
  if(pack&&pack.index+pack.count<=i)return i;
 }
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i];if(!/^\d{3,12}$/.test(t)||ocrExpiryToken(t))continue;
  const pack=ocrPackAt(tokens,i);
  if(pack&&pack.index+pack.count<=i)return i;
 }
 return -1;
}
function parseOcrRowsSingleLine(text,layout='',allowPartial=false){
 const out=[],codes=['CARUS','IND','INTA','MAN','MANKI','MYCON','RAK','MIR','VIR','ZEN','JUSV','USV','BLU','LUP','ERI','OAK','LAC','ME'];
 const ignore=/^(total|grand total|subtotal|cgst|sgst|igst|tax|discount|invoice|bill|date|description|particulars|item name|qty|quantity|batch|expiry|hsn|mrp|rate|amount|terms|thanks|cash|delivery|customer|supplier|gstin|phone|address|pin|state|page|gross|net|goods value|taxable value)\b/i;
 for(const line of normalizeOcrText(text)){
  if(line.length>450||ignore.test(line))continue;const ts=line.split(/\s+/).map(ocrCleanToken).filter(Boolean);if(ts.length<3)continue;
  const mfg=ocrFindMfg(ts,codes),exp=[];for(let i=0;i<ts.length;i++)if(ocrExpiryToken(ts[i]))exp.push(i);if(exp.length>1)continue;
  const ei=exp.length?exp[0]:-1;let bi=ei>=0?ocrFindBatch(ts,ei,mfg.index):-1;if(bi<0)bi=ocrFindBatchAfterPack(ts);if(bi<0)continue;
  const batch=ocrCleanToken(ts[bi])+(ei>bi+1?ocrCleanToken(ts[bi+1]):'');if(batch.length<3)continue;
  const pack=ocrPackAt(ts,bi),nameLimit=pack&&pack.index<bi?pack.index:bi;let nt=ts.slice(0,nameLimit);
  const mi=mfg.index<nameLimit?mfg.index:-1;if(mi>=0)nt=nt.slice(mi+1);else if(nt.length&&/^\d{4,10}$/.test(nt[0]))nt.shift();
  let gstFromBefore='';if(nt.length>1&&/^\d{1,2}(?:\.\d{1,2})?%?$/.test(nt[0])){const g=Number(nt[0].replace('%',''));if(g>0&&g<=28)gstFromBefore=g;nt.shift()}
  nt=nt.filter(t=>!/^(HSN|MFG|GST|S\.?DIS|P\.?DIS)$/i.test(t));
  while(nt.length&&(/^\d{1,2}(?:\.\d{1,2})?%?$/.test(nt[0])||mi>=0&&/^[SO]$/i.test(nt[0]))&&nt.length>1)nt.shift();
  const name=nt.join(' ').replace(/[^A-Za-z0-9+./-]+/g,' ').replace(/\s+/g,' ').trim();
  if(name.length>110||name.split(/\s+/).filter(Boolean).length>14||!/[A-Za-z]{2}/.test(name))continue;
  let after=ts.slice((ei>=0?ei:bi)+1),skipped=0;while(after.length&&ocrNumberToken(after[0])===null&&skipped<5){after.shift();skipped++}
  if(after.length&&/^(0?[1-9]|1[0-2])\d{2}$/.test(ocrCleanToken(after[0])))after.shift();
  const nums=[];for(const t of after){const n=ocrNumberToken(t);if(!n)break;nums.push(n)}
  let num=ocrMapNumbers(nums,layout||detectOcrNumberLayout(text));
  if(allowPartial&&nums.length===3){num.mrp=nums[0].value;num.qty=0;num.free=0;num.rate=nums[1].value;num.amount=nums[2].value}
  if((!num.qty||!num.mrp)&&nums.length>=4){
   const alt=ocrMapNumbers(nums,(layout||detectOcrNumberLayout(text))==='QTY_FIRST'?'MRP_FIRST':'QTY_FIRST');
   if(alt.qty>0&&alt.mrp>0&&Number.isInteger(alt.qty))num=alt;
  }
  const e=ei>=0?ocrExpiryToken(ts[ei]):null;let expiry=e?.value||'';
  if(e){const y=e.year,now=new Date().getFullYear();if(y<now-1||y>now+15)expiry=''}
  const gstPercent=nums.length>=7&&nums[nums.length-1].value<=28?nums[nums.length-1].value:gstFromBefore;
  const sm=line.match(/\b(\d+)\s*\+\s*(\d+)\b/),scheme=sm?sm[1]+'+'+sm[2]:'';
  const med=matchMedicineInLine(name+' '+line),company=extractOcrCompany(line,med?.company||'').company||mfg.code;
  const row={medicineId:med?(med.id||med.name):'',medicineName:med?.name||name,company,pack:pack?.value||'',batch,expiry,qty:num.qty,free:num.free,mrp:num.mrp,rate:num.rate,amount:num.amount,gstPercent,scheme,netRate:0,type:med?.type||'',sourceLine:line};row._ocrWarnings=[];if(!row.expiry)row._ocrWarnings.push('expiry');if(!row.pack)row._ocrWarnings.push('pack');if(!row.qty)row._ocrWarnings.push('qty');if(!row.mrp)row._ocrWarnings.push('mrp');if(!row.rate)row._ocrWarnings.push('rate');if(nums.length<7)row._ocrWarnings.push('gstPercent');if(row.mrp>10000&&row.rate>0&&row.amount>0&&row.rate/row.mrp<.1&&row.amount/(row.mrp*Math.max(1,row.qty))<.1){row.mrp=0;row._ocrWarnings.push('mrp')}
  const dupe=out.find(x=>ocrBatchKey(x.batch)===ocrBatchKey(batch)&&ocrBatchKey(batch)!==''&&(x.expiry===expiry||!x.expiry||!expiry)&&ocrNameSimilarity(x.medicineName,row.medicineName)>=.35);
  if(dupe){if(ocrRowQuality(row)>ocrRowQuality(dupe))Object.assign(dupe,row)}else out.push(row);
 }
 return out.slice(0,60);
}
function parseOcrRows(text,layout=''){
 const lines=normalizeOcrText(text),used=layout||detectOcrNumberLayout(text),out=[];
 const add=(candidate)=>{for(const row of parseOcrRowsSingleLine(candidate,used)){const same=out.find(x=>ocrBatchKey(x.batch)===ocrBatchKey(row.batch)&&ocrBatchKey(row.batch)!==''&&(!x.expiry||!row.expiry||x.expiry===row.expiry)&&ocrNameSimilarity(x.medicineName,row.medicineName)>=.42);if(!same)out.push(row);else if(ocrRowQuality(row)>ocrRowQuality(same))Object.assign(same,row)}};
 for(let i=0;i<lines.length;i++){
  add(lines[i]);
  // Recover rows where the product/batch and expiry/numbers were split across adjacent OCR lines.
  for(let n=2;n<=3&&i+n<=lines.length;n++){
   const joined=lines.slice(i,i+n).join(' ');
   if(joined.length>260)break;
   const expiryCount=(joined.match(/\b(?:0?[1-9]|1[0-2])[\/-](?:20\d{2}|\d{2})\b/g)||[]).length;
   const hasBatch=/\b(?:\d{6,12}|(?=[A-Z0-9/-]*\d)[A-Z0-9/-]{4,18})\b/i.test(joined);
   if(expiryCount===1&&hasBatch)add(joined);
  }
 }
 return out.slice(0,100);
}function ocrRowQuality(row){
 const name=String(row.medicineName||'').trim(),words=name.split(/\s+/).filter(Boolean);
 let score=0;
 if(name.length>=3&&name.length<=60)score+=3;
 if(words.length>=1&&words.length<=6)score+=2;
 if(row.company)score++;
 if(row.pack)score++;
 if(String(row.batch||'').length>=3)score++;
 if(/^\d{2}\/20\d{2}$/.test(String(row.expiry||'')))score++;
 if(+row.qty>0)score++;
 if(+row.mrp>0)score++;
 if(+row.rate>0)score++;
 if(+row.amount>0)score++;
 if(String(row.sourceLine||'').length<=120)score++;
 return score;
}
function mergeOcrPassRows(passResults){
 const pages=new Map();for(const p of passResults||[]){const label=String(p.label||''),page=(label.match(/पान\s*\d+\s*\/\s*\d+/)||[])[0]||'page-1';if(!pages.has(page))pages.set(page,[]);pages.get(page).push(p)}
 const result=[],priority=p=>{const l=String(p.label||'');if(l.includes('Column Table PSM6'))return 0;if(l.includes('Row Crop PSM7'))return 1;if(l.includes('Row Crop PSM4'))return 2;if(l.includes('Row Crop PSM11'))return 3;if(l.includes('Header Table PSM6'))return 4;if(l.includes('Table Crop PSM6'))return 5;if(l.includes('Focus Table PSM4'))return 6;if(l.includes('Header Table PSM4'))return 7;if(l.includes('Full Page'))return 8;if(l.includes('Sparse'))return 9;return 10};
 const good=r=>{const line=String(r?.sourceLine||''),batch=String(r?.batch||'');return !!r&&!!r.medicineName&&!!batch&&!!r.pack&&(!r.expiry||/^\d{2}\/20\d{2}$/.test(String(r.expiry)))&&line.length<=320&&!/\b(?:bill\s*time|page\s+\d|contact|gstin|invoice\s*no|mail|ifsc|bank|account|state\s*code|drug\s*licen[cs]e|fssai|grand\s*total|taxable|goods\s*value)\b/i.test(line)&&!/^\d{1,2}:\d{2}(?::\d{2})?(?:AM|PM)?$/i.test(batch)&&/[A-Za-z]{2}/.test(String(r.medicineName))};
 const fields=['company','pack','batch','expiry','qty','free','mrp','rate','amount','gstPercent','scheme','netRate','medicineId','type'],numeric=new Set(['qty','free','mrp','rate','amount','gstPercent','netRate']);
 const hasValue=(k,v)=>v!==''&&v!=null&&(typeof v!=='number'||v!==0||k==='free'||k==='gstPercent');
 const weight=(k,pass)=>String(pass).includes('Column Table PSM6')&&['pack','batch','expiry','qty','free'].includes(k)?4:1;
 const equal=(k,a,b)=>numeric.has(k)?Number.isFinite(+a)&&Number.isFinite(+b)&&Math.abs(+a-(+b))<.005:k==='batch'?ocrTokenSimilarity(a,b)>=.84:String(a||'').toUpperCase().replace(/[^A-Z0-9]/g,'')===String(b||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 const addVote=(map,k,value,pass,quality)=>{if(!hasValue(k,value))return;if(!map[k])map[k]=[];let v=map[k].find(x=>equal(k,x.value,value));if(!v){v={value,passes:new Set(),weight:0,quality};map[k].push(v)}if(!v.passes.has(pass)){v.passes.add(pass);v.weight+=weight(k,pass);v.quality=Math.max(v.quality,quality)}};
 const finishVotes=(row,votes)=>{
  const conflicts=[];
  for(const k of fields){
   const groups=votes[k]||[];
   if(!groups.length){if(numeric.has(k))row[k]=0;else row[k]='';if(k==='gstPercent')row._ocrWarnings=[...(row._ocrWarnings||[]),'gstPercent'];continue}
   groups.sort((x,y)=>y.weight-x.weight||y.quality-x.quality);
   const first=groups[0],second=groups[1];
   if(second&&first.weight===second.weight){row[k]=numeric.has(k)?0:'';conflicts.push(k)}else row[k]=first.value
  }
  row._ocrConflicts=[...new Set([...(row._ocrConflicts||[]),...conflicts])];
  row._ocrWarnings=[...new Set(row._ocrWarnings||[])];
  const verified={expiry:/^\d{2}\/20\d{2}$/.test(String(row.expiry||'')),pack:!!row.pack,qty:+row.qty>0,mrp:+row.mrp>0,rate:+row.rate>0,gstPercent:row.gstPercent!==''&&row.gstPercent!=null&&Number.isFinite(+row.gstPercent)};
  row._ocrWarnings=row._ocrWarnings.filter(k=>!verified[k]);
  return row
 }
 for(const group of pages.values()){const layout=ocrPageNumberLayout(group),candidates=[];for(const p of group){const label=String(p.label||'');if(!label.includes('Filtered Table Rows'))continue;const lines=normalizeOcrText(p.text||'');const parsed=lines.flatMap(line=>parseOcrRowsSingleLine(line,layout,false));for(const row of parsed)if(good(row))candidates.push({row,pass:label,quality:ocrRowQuality(row)})}
  candidates.sort((x,y)=>y.quality-x.quality||priority({label:x.pass})-priority({label:y.pass}));const page=[];
  for(const item of candidates){const src=item.row;let match=null,best=0;for(const dst of page){const batchSame=ocrBatchKey(dst.batch)===ocrBatchKey(src.batch)&&ocrBatchKey(src.batch)!=='',ns=ocrNameSimilarity(dst.medicineName,src.medicineName),sameExpiry=!dst.expiry||!src.expiry||String(dst.expiry)===String(src.expiry);if(batchSame&&sameExpiry&&ns>=.35&&ns>best){best=ns;match=dst}}
   if(!match){const row={...src,_ocrConflicts:[...(src._ocrConflicts||[])],_ocrWarnings:[...(src._ocrWarnings||[])]};row._ocrVotes={};for(const k of fields)addVote(row._ocrVotes,k,src[k],item.pass,item.quality);row._ocrPasses=[item.pass];page.push(row)}
   else{if(!match._ocrVotes)match._ocrVotes={};if(!match._ocrPasses)match._ocrPasses=[];if(!match._ocrPasses.includes(item.pass)){for(const k of fields)addVote(match._ocrVotes,k,src[k],item.pass,item.quality);match._ocrPasses.push(item.pass)}for(const k of src._ocrWarnings||[])if(!match._ocrWarnings.includes(k))match._ocrWarnings.push(k);if(ocrNameSimilarity(match.medicineName,src.medicineName)>=.42&&item.quality>(match._ocrNameQuality||0)){match.medicineName=src.medicineName;match._ocrNameQuality=item.quality}if(src.sourceLine&&src.sourceLine!==match.sourceLine&&!String(match.sourceLine||'').includes(src.sourceLine))match.sourceLine=(match.sourceLine?'\n[दुसरी OCR ओळ] ':'')+src.sourceLine}
  }
  for(const row of page)finishVotes(row,row._ocrVotes||{});result.push(...page)
 }
 return result.slice(0,100);
}
function purchaseRowAmount(r){
 const rate=Number(r?.rate)||0,gst=Number(r?.gstPercent)||0,qty=Number(r?.qty)||0;
 if(rate<=0||qty<=0||gst<0||gst>100)return 0;
 return Math.round((rate*(1+gst/100)*qty+Number.EPSILON)*100)/100;
}
function renderPurchaseDraft(){
 const box=$('pOcrDraftList');if(!box)return;
 box.innerHTML=purchaseDraftRows.map((r,i)=>'<div class="ocr-row" data-ocr-row="'+i+'"><div class="ocr-row-head"><b>औषध '+(i+1)+'</b><button type="button" class="danger" data-ocr-remove="'+i+'">काढा</button></div>'+((r._ocrConflicts?.length||r._ocrWarnings?.length)?'<div class="notice ocr-conflict-notice">OCR मतभेद / संशय: '+esc([...new Set([...(r._ocrConflicts||[]),...(r._ocrWarnings||[])])].join(', '))+' — बिलाशी तपासून दुरुस्त करा.</div>':'')+'<label>Medicine Name (फक्त औषधाचे नाव)</label><input data-k="medicineName" value="'+esc(r.medicineName||'')+'" placeholder="औषधाचे नाव"><div class="grid"><div><label>Company Name (MFG)</label><input data-k="company" value="'+esc(r.company||'')+'" placeholder="उत्पादक कंपनी"></div><div><label>Pack Size (PKG)</label><input data-k="pack" value="'+esc(r.pack||'')+'" placeholder="उदा. 100 ML / 1 LTR"></div></div><div class="muted">Company (MFG), Medicine Name आणि Pack Size (PKG) स्वतंत्र नोंदवले जातील. Medicine Master मध्ये Add करण्याची गरज नाही.</div><label>Schedule H1 आहे का?</label><select data-k="scheduleH1"><option value="no">नाही</option><option value="yes">होय</option></select><label>प्रकार</label><select data-k="type"><option value="">प्रकार निवडा</option><option value="Human">Human</option><option value="Veterinary">Veterinary</option></select><div class="grid"><div><label>Batch</label><input data-k="batch" value="'+esc(r.batch)+'"></div><div><label>Expiry (MM/YYYY)</label><input data-k="expiry" value="'+esc(r.expiry)+'" placeholder="08/2027"></div><div><label>MRP</label><input data-k="mrp" type="number" min="0" step=".01" value="'+(r.mrp||'')+'"></div><div><label>Qty</label><input data-k="qty" type="number" min="0" value="'+(r.qty||'')+'"></div><div><label>Free Qty</label><input data-k="free" type="number" min="0" value="'+(r.free||0)+'"></div><div><label>Purchase Rate / PTR</label><input data-k="rate" type="number" min="0" step=".01" value="'+(r.rate||'')+'"></div><div><label>Scheme (उदा. 10+1)</label><input data-k="scheme" value="'+esc(r.scheme||'')+'" placeholder="उदा. 10+1 (असल्यास)"></div><div><label>Net Rate (Supplier ने दिलेला)</label><input data-k="netRate" type="number" min="0" step=".01" value="'+(r.netRate||'')+'" placeholder="असल्यास भरा"></div><div><label>GST %</label><input data-k="gstPercent" type="number" min="0" max="100" step=".01" value="'+(r.gstPercent||'')+'" placeholder="उदा. 5 / 12 / 18"></div><div><label>Amount (Rate + GST × Qty)</label><input data-k="amount" type="number" min="0" step=".01" value="'+(purchaseRowAmount(r)||'')+'" readonly></div></div><details><summary>OCR मधील मूळ ओळ</summary><p class="muted">'+esc(r.sourceLine||r.medicineName||'')+'</p></details></div>').join('');
 purchaseDraftRows.forEach((r,i)=>{const el=box.querySelector('[data-ocr-row="'+i+'"]');const type=el?.querySelector('[data-k="type"]');if(type)type.value=r.type||'';const h1=el?.querySelector('[data-k="scheduleH1"]');if(h1)h1.value=r.scheduleH1===true||r.scheduleH1==='yes'?'yes':'no';el?.querySelectorAll('[data-k]').forEach(inp=>inp.addEventListener('input',()=>{const k=inp.dataset.k;r[k]=inp.type==='number'?Number(inp.value):inp.value;if(['rate','qty','gstPercent'].includes(k)){const amountInput=el?.querySelector('[data-k="amount"]');if(amountInput)amountInput.value=purchaseRowAmount(r)||''}if(Array.isArray(r._ocrConflicts))r._ocrConflicts=r._ocrConflicts.filter(x=>x!==k);if(Array.isArray(r._ocrWarnings))r._ocrWarnings=r._ocrWarnings.filter(x=>x!==k);const notice=el?.querySelector('.ocr-conflict-notice');if(notice){const pending=[...new Set([...(r._ocrConflicts||[]),...(r._ocrWarnings||[])])];if(pending.length)notice.textContent='OCR मतभेद / संशय: '+pending.join(', ')+' — बिलाशी तपासून दुरुस्त करा.';else notice.remove()}}))});
 box.querySelectorAll('[data-ocr-remove]').forEach(b=>b.onclick=()=>{purchaseDraftRows.splice(+b.dataset.ocrRemove,1);renderPurchaseDraft()})
}
$('pAddOcrRow')?.addEventListener('click',()=>{purchaseDraftRows.push({medicineId:'',medicineName:'',company:'',pack:'',batch:'',expiry:'',qty:0,free:0,rate:0,scheduleH1:'no',sourceLine:'Manual row'});renderPurchaseDraft()});
async function fileToCanvases(file){
 if(file.type==='application/pdf'){if(!window.pdfjsLib)throw Error('PDF वाचण्याची सुविधा लोड झाली नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;if(pdf.numPages>5)throw Error('एका PDF मधील जास्तीत जास्त पहिली 5 पाने वाचता येतील.');const out=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),vp=page.getViewport({scale:1.65}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;out.push(c)}return out}
 if(!file.type.startsWith('image/'))throw Error('फक्त बिलाचा फोटो किंवा PDF निवडा.');
 const url=URL.createObjectURL(file);try{const img=await new Promise((ok,no)=>{const x=new Image();x.onload=()=>ok(x);x.onerror=no;x.src=url}),scale=Math.min(2.2,3000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return [c]}finally{URL.revokeObjectURL(url)}
}
$('pReadBill')?.addEventListener('click',async()=>{
 const f=purchaseFile();
 if(!f)return alert('आधी बिलाचा फोटो किंवा PDF निवडा.');
 if(!navigator.onLine)return alert('बिल वाचण्यासाठी इंटरनेट सुरू करा. Offline OCR उपलब्ध नाही.');
 if(!window.Tesseract)return alert('OCR सुविधा लोड झाली नाही. इंटरनेट सुरू करून पेज पुन्हा उघडा.');
 const btn=$('pReadBill'),status=$('pOcrStatus');
 btn.disabled=true;const ocrStartedAt=Date.now();status.textContent='बिल वाचत आहे... कृपया थांबा.';
 try{
  const canvases=await fileToCanvases(f),worker=await Tesseract.createWorker('eng',1,{logger:m=>{if(m.status==='recognizing text')status.textContent='बिल वाचत आहे... '+Math.round((m.progress||0)*100)+'%'}});
  const passes=[],rawSections=[];
  let recognitionCount=0;
  const addPass=(label,result)=>{
   const textValue=String(result?.data?.text||'').trim();
   if(textValue)rawSections.push('['+label+' — पूर्ण OCR मजकूर; औषध शोधासाठी थेट वापरलेला नाही]\n'+textValue);
   const table=ocrTableBodyRows(result?.data||{});
   if(table.rows.length){
    const payload=[table.header,...table.rows].filter(Boolean).join('\n');
    passes.push({label:label+' Filtered Table Rows',text:payload});
    rawSections.push('['+label+' — टेबलमधील तपासलेल्या row anchors]\n'+table.rows.join('\n'));
   }
  };
  try{
   for(let n=0;n<canvases.length;n++){
    const src=canvases[n],pageLabel='पान '+(n+1)+'/'+canvases.length;
    status.textContent=pageLabel+' — पहिलं वाचन (पूर्ण बिल)...';
    await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
    const full=await worker.recognize(src,{}, {blocks:true});
    recognitionCount++;
    addPass(pageLabel+' Full Page PSM6',full);

    // One focused table crop is the only second pass; no per-row or per-column OCR loops.
    const headerY=ocrTableHeaderY(full.data);
    const cropTop=headerY!==null?Math.max(0,headerY-5):Math.round(src.height*.12);
    const fullLines=ocrBlockLines(full.data);
    const footer=fullLines.find(x=>x.cy>cropTop+src.height*.18&&/\b(?:grand\s*total|goods\s*value|taxable\s*value|amount\s*in\s*words|bank\s*(?:name|details)|terms\s*&?\s*conditions|invoice\s*value)\b/i.test(x.text));
    const cropBottom=footer?Math.max(cropTop+Math.round(src.height*.25),footer.top-5):src.height;
    if(cropBottom-cropTop>Math.round(src.height*.15)){
     const crop=document.createElement('canvas');
     const cropScale=Math.min(1.15,3450/Math.max(1,src.width));
     crop.width=Math.max(1,Math.round(src.width*cropScale));
     crop.height=Math.max(1,Math.round((cropBottom-cropTop)*cropScale));
     const cropCtx=crop.getContext('2d');cropCtx.imageSmoothingEnabled=true;
     try{cropCtx.filter='grayscale(1) contrast(1.22) brightness(1.03)'}catch(e){}
     cropCtx.drawImage(src,0,cropTop,src.width,cropBottom-cropTop,0,0,crop.width,crop.height);
     status.textContent=pageLabel+' — दुसरं वाचन (फक्त औषधांचा टेबल भाग)...';
     await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
     const table=await worker.recognize(crop,{}, {blocks:true});
     recognitionCount++;
     addPass(pageLabel+' Table Crop PSM6',table);
     await worker.setParameters({tessedit_pageseg_mode:'4',preserve_interword_spaces:'1'});
     const tableRows=await worker.recognize(crop,{}, {blocks:true});
     recognitionCount++;
     addPass(pageLabel+' Table Crop PSM4',tableRows);
    }
   }
  }finally{await worker.terminate()}
  const raw=rawSections.join('\n\n');
  if(!raw)throw Error('OCR ला बिलातील मजकूर वाचता आला नाही. फोटो स्पष्ट/सरळ करून पुन्हा प्रयत्न करा.');
  $('pOcrRaw').value=raw;
  const sup=db.suppliers.find(s=>String(s.name||'').length>2&&raw.toLowerCase().includes(String(s.name).toLowerCase()));
  if(sup){$('pSupplier').value=String(db.suppliers.indexOf(sup));$('pSupplierSearch').value=sup.name}
  const bill=raw.match(/(?:invoice|bill)\s*(?:no|number|#)?\s*[:.-]?\s*([A-Z0-9/-]{3,})/i);
  if(bill&&!$('pBill').value)$('pBill').value=bill[1];
  const dt=parseInvoiceDate(raw);if(dt&&!$('pDate').value)$('pDate').value=dt;
  purchaseDraftRows=mergeOcrPassRows(passes);
  if(!purchaseDraftRows.length)purchaseDraftRows=[{medicineId:'',medicineName:'',company:'',pack:'',batch:'',expiry:'',qty:0,free:0,rate:0,sourceLine:'टेबलमधील वैध औषध ओळी सापडल्या नाहीत. औषधांची नोंद स्वतः जोडा.'}];
  renderPurchaseDraft();$('pOcrReview').classList.remove('hidden');
  status.textContent='वाचन पूर्ण. '+recognitionCount+' OCR स्कॅन. '+purchaseDraftRows.length+' संभाव्य औषधांच्या ओळी. वेळ '+Math.max(1,Math.round((Date.now()-ocrStartedAt)/1000))+' सेकंद. अस्पष्ट माहिती स्वतः तपासा.';
 }catch(e){
  status.textContent='OCR अयशस्वी: '+(e.message||'अज्ञात अडचण');
  alert(e.message||'बिल वाचताना अडचण आली.');
 }finally{btn.disabled=false}
});$('pClearAttachment')?.addEventListener('click',()=>{$('pBillPhoto').value='';$('pBillPdf').value='';$('pBillAttachmentName').textContent='बिल निवडलेले नाही';$('pOcrStatus').textContent='';$('pOcrReview').classList.add('hidden');purchaseDraftRows=[]});
$('pBillPhoto')?.addEventListener('change',()=>{if($('pBillPhoto').files.length)$('pBillPdf').value='';$('pBillAttachmentName').textContent=$('pBillPhoto').files[0]?.name||'बिल निवडलेले नाही'});
// File inputs are directly touchable overlays on their labels for reliable Android WebView user activation.
$('pBillPdf')?.addEventListener('change',()=>{if($('pBillPdf').files.length)$('pBillPhoto').value='';$('pBillAttachmentName').textContent=$('pBillPdf').files[0]?.name||'बिल निवडलेले नाही'});
$('pPayMode').onchange=()=>{const mode=$('pPayMode').value,amount=(+$('pQty').value||0)*(+$('pRate').value||0);if(mode==='Cash'||mode==='UPI')$('pPaid').value=amount.toFixed(2);else if(mode==='Credit')$('pPaid').value='0'};['pQty','pRate'].forEach(id=>$(id).addEventListener('input',()=>{if(['Cash','UPI'].includes($('pPayMode').value))$('pPaid').value=((+$('pQty').value||0)*(+$('pRate').value||0)).toFixed(2)}));
$('savePurchase').onclick=()=>{const i=+$('pMed').value,m=db.stockItems[i],qty=+$('pQty').value;if(!m||qty<1||!$('pBatch').value.trim()||!$('pExpiry').value.trim())return alert('Medicine, quantity, Batch आणि Expiry भरा');const sp=db.suppliers[+$('pSupplier').value];if(!sp)return alert('Supplier निवडा किंवा याच स्क्रीनवर New Supplier Add करा.');const mode=$('pPayMode').value,amount=qty*(+$('pRate').value||0),paid=mode==='Cash'||mode==='UPI'?amount:(mode==='Credit'?0:(+$('pPaid').value||0));if(paid<0||paid>amount+0.009)return alert('दिलेली पेमेंट रक्कम खरेदी रकमेपेक्षा जास्त किंवा चुकीची आहे.');if(mode==='Partial'&&paid<=0&&amount>0)return alert('Partial पेमेंटसाठी दिलेली रक्कम भरा.');addPurchaseRecords([{m,batch:$('pBatch').value.trim(),expiry:$('pExpiry').value.trim(),qty,free:+$('pFree').value||0,rate:+$('pRate').value||0,scheduleH1:$('pH1').value==='yes'}],sp,mode,paid)};
function addPurchaseRecords(rows,sp,mode,paidTotal){
 const valid=rows.filter(r=>r.m&&r.qty>0&&String(r.batch||'').trim()&&String(r.expiry||'').trim());if(!valid.length){alert('किमान एक औषध निवडा आणि Batch, Expiry, Qty भरा.');return false}if(valid.length!==rows.length){alert('काही औषधांची माहिती अपूर्ण आहे. प्रत्येक ओळ तपासा.');return false}
 const total=valid.reduce((a,r)=>a+purchaseRowAmount(r),0);if(paidTotal<0||paidTotal>total+.009){alert('पेमेंट रक्कम एकूण खरेदीपेक्षा जास्त आहे.');return false}let remaining=paidTotal;const added=[],addedItems=[];
 for(const r of valid){const m=r.m;m.id=m.id||m.name;if(!db.stockItems.some(x=>(x.id||x.name)===m.id)){db.stockItems.push(m);addedItems.push(m)}const amount=purchaseRowAmount(r),rowPaid=mode==='Cash'||mode==='UPI'?amount:(mode==='Credit'?0:Math.min(remaining,amount));remaining=Math.max(0,remaining-rowPaid);const h1=r.scheduleH1===true||r.scheduleH1==='yes';m.scheduleH1=h1;const p={id:'purchase-'+Date.now()+'-'+Math.random().toString(16).slice(2),supplier:sp.name,supplierId:sp.id||sp.name,bill:$('pBill').value.trim(),date:$('pDate').value,medicine:m.name,company:String(r.company||m.company||'').trim(),pack:String(r.pack||'').trim(),batch:String(r.batch).trim(),expiry:String(r.expiry).trim(),qty:+r.qty,free:+r.free||0,rate:+r.rate||0,mrp:+r.mrp||0,amount:purchaseRowAmount(r),invoiceAmount:+r.amount||0,gstPercent:+r.gstPercent||0,scheme:String(r.scheme||'').trim(),netRate:+r.netRate||0,scheduleH1:h1,paymentMode:mode,paidAtPurchase:+rowPaid.toFixed(2)};
 const existing=db.batches.find(b=>b.medicineId===m.id&&b.batch===p.batch&&b.expiry===p.expiry);if(existing){const oldQty=existing.qty;existing.qty+=p.qty+p.free;added.push({p,existing,oldQty})}else{const batch={id:'batch-'+Date.now()+'-'+Math.random().toString(16).slice(2),medicineId:m.id,medicine:m.name,batch:p.batch,expiry:p.expiry,qty:p.qty+p.free,createdAt:new Date().toISOString(),source:'Purchase',supplierId:p.supplierId,supplier:p.supplier,bill:p.bill,rate:p.rate};db.batches.push(batch);added.push({p,batch})}m.batch=p.batch;m.expiry=p.expiry;m.buy=p.rate;db.purchases.push(p)}
 if(!save()){for(const x of added.slice().reverse()){db.purchases.pop();if(x.existing)x.existing.qty=x.oldQty;else{const n=db.batches.indexOf(x.batch);if(n>=0)db.batches.splice(n,1)}}for(const m of addedItems){const i=db.stockItems.indexOf(m);if(i>=0)db.stockItems.splice(i,1)}return false}render();alert(valid.length+' औषधांची Purchase नोंद झाली आणि Stock अपडेट झाला. मूळ फोटो/PDF अॅपमध्ये साठवलेला नाही.');return true
}
$('pSaveOcrPurchase')?.addEventListener('click',()=>{const sp=db.suppliers[+$('pSupplier').value];if(!sp)return alert('Supplier निवडा. बिलातून Supplier ओळखला नसेल तर स्वतः निवडा किंवा New Supplier Add करा.');const pendingItems=new Map();const rows=purchaseDraftRows.map(r=>{const name=String(r.medicineName||'').trim(),key=name.toLowerCase();let m=db.stockItems.find(x=>String(x.name||'').trim().toLowerCase()===key)||pendingItems.get(key);if(!m&&name){m={id:'item-'+Date.now()+'-'+Math.random().toString(16).slice(2),name,company:String(r.company||'').trim(),pack:String(r.pack||'').trim(),type:r.type,units:1,buy:+r.rate||0,source:'Purchase'};pendingItems.set(key,m)}if(m&&r.type)m.type=r.type;if(m&&r.company)m.company=String(r.company).trim();if(m&&r.pack)m.pack=String(r.pack).trim();return {...r,m}});if(rows.some(r=>!r.medicineName||!r.medicineName.trim()))return alert('प्रत्येक औषधाचे नाव तपासा.');if(rows.some(r=>!r.type||!['Human','Veterinary'].includes(r.type)))return alert('प्रत्येक औषधाचा Human / Veterinary प्रकार निवडा.');if(rows.some(r=>(r._ocrConflicts&&r._ocrConflicts.length)||(r._ocrWarnings&&r._ocrWarnings.length)))return alert('काही OCR माहिती जुळत नाही किंवा संशयास्पद आहे. सूचना असलेल्या फील्डमध्ये बिलानुसार दुरुस्ती करा; त्यानंतरच Purchase Save करा.');if(rows.some(r=>!r.batch||!r.expiry||!r.qty||!r.rate))return alert('प्रत्येक औषधाचे Batch, Expiry, Qty आणि Rate तपासा.');const normProduct=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const supplierComparisons=[];
for(const row of rows){
 const currentPack=normProduct(row.pack||row.m.pack),currentName=normProduct(row.medicineName);
 const previous=(db.purchases||[]).filter(p=>normProduct(p.medicine)===currentName&&normProduct(p.pack)===currentPack&&String(p.supplier||'')!==String(sp.name||''));
 if(!previous.length)continue;
 const latestBySupplier=new Map();
 for(const p of previous){const key=p.supplier||'Supplier';const old=latestBySupplier.get(key);if(!old||String(p.date||'')>String(old.date||''))latestBySupplier.set(key,p)}
 for(const [supplier,p] of latestBySupplier){
  const changed=(+p.rate!==+row.rate)||(+p.mrp!==+row.mrp)||String(p.scheme||'')!==String(row.scheme||'')||(+p.netRate!==+row.netRate);
  if(changed)supplierComparisons.push({medicine:row.medicineName,oldSupplier:supplier,newSupplier:sp.name,oldRate:+p.rate||0,newRate:+row.rate||0,oldMrp:+p.mrp||0,newMrp:+row.mrp||0,oldScheme:p.scheme||'—',newScheme:row.scheme||'—',oldNet:+p.netRate||0,newNet:+row.netRate||0,date:p.date||''});
 }
}
const mode=$('pPayMode').value,total=rows.reduce((a,r)=>a+purchaseRowAmount(r),0),paid=mode==='Cash'||mode==='UPI'?total:(mode==='Credit'?0:(+$('pPaid').value||0));if(mode==='Partial'&&paid<=0&&total>0)return alert('Partial पेमेंटची रक्कम भरा.');if(!addPurchaseRecords(rows,sp,mode,paid))return;if(supplierComparisons.length){const note=supplierComparisons.map(x=>x.medicine+'\\n'+x.oldSupplier+' ('+(x.date||'जुनी खरेदी')+'): PTR ₹'+x.oldRate+' | MRP ₹'+x.oldMrp+' | Scheme '+x.oldScheme+' | Net Rate '+(x.oldNet?'₹'+x.oldNet:'—')+'\\n'+x.newSupplier+': PTR ₹'+x.newRate+' | MRP ₹'+x.newMrp+' | Scheme '+x.newScheme+' | Net Rate '+(x.newNet?'₹'+x.newNet:'—')).join('\\n\\n');alert('Supplier-wise खरेदी तुलना — माहिती\\n\\n'+note)}purchaseDraftRows=[];$('pOcrReview').classList.add('hidden');$('pBillPhoto').value='';$('pBillPdf').value='';$('pBillAttachmentName').textContent='बिल निवडलेले नाही';$('pOcrStatus').textContent=''});
$('saveManualStock')?.addEventListener('click',()=>{const m=db.stockItems[+$('stockAddMed').value],qty=+$('stockAddQty').value,batch=$('stockAddBatch').value.trim(),expiry=$('stockAddExpiry').value.trim();if(!m||qty<=0||!batch||!expiry)return alert('Medicine, Batch, Expiry आणि Quantity भरा.');m.id=m.id||m.name;const existing=db.batches.find(b=>b.medicineId===m.id&&b.batch===batch&&b.expiry===expiry);if(existing)existing.qty+=qty;else db.batches.push({id:'batch-'+Date.now()+'-'+Math.random().toString(16).slice(2),medicineId:m.id,medicine:m.name,batch,expiry,qty,createdAt:new Date().toISOString(),source:'Manual Stock Add'});if($('stockAddRate').value)m.buy=+$('stockAddRate').value;if(!save())return;['stockAddQty','stockAddBatch','stockAddExpiry','stockAddRate'].forEach(id=>$(id).value='');$('stockAddMed').value='';render();alert('Manual Stock Add झाला.')});
function renderPurchaseFiles(){const el=$('purchaseHistoryList');if(!el)return;el.innerHTML=db.purchases.slice().reverse().map(p=>'<div class="medicine-result"><b>'+esc(p.supplier||'Supplier')+' • '+esc(p.bill||'Bill No. नाही')+'</b><div class="muted">'+esc(p.date||'')+' • '+esc(p.medicine||'')+' • Batch '+esc(p.batch||'')+' • Expiry '+esc(p.expiry||'')+'</div><div class="muted">Qty '+(+p.qty||0)+' + Free '+(+p.free||0)+' • Rate '+money(p.rate)+' • GST '+(+p.gstPercent||0)+'%</div></div>').join('')||'<p class="muted">Purchase नोंदी उपलब्ध नाहीत.</p>'}
const renderBeforePurchaseFiles=render;render=function(){renderBeforePurchaseFiles();renderPurchaseFiles()};
let rowCount=0;function addRow(){let id=++rowCount,d=document.createElement('div');d.className='itemrow';d.innerHTML=`<div><label>औषध</label><select class="bi-med"><option value="">निवडा</option>${db.stockItems.map((m,i)=>({m,i})).filter(x=>medicineType(x.m)===$('billType').value).map(({m,i})=>`<option value="${i}">${esc(m.name)}</option>`).join('')}</select><label>Batch / Expiry / Stock</label><select class="bi-batch"><option value="">आधी औषध निवडा</option></select></div><div><label>Qty (units)</label><input class="bi-qty" type="number" min="1" value="1"><label>Schedule H1 आहे का?</label><select class="bi-h1"><option value="no" selected>नाही</option><option value="yes">होय</option></select></div><div><label>Amount</label><input class="bi-amt" type="number" min="0" step=".01" placeholder="₹"></div>`;let medSel=d.querySelector('.bi-med'),batchSel=d.querySelector('.bi-batch');medSel.addEventListener('change',()=>{let m=db.stockItems[+medSel.value];batchSel.innerHTML='<option value="">Batch निवडा</option>'+db.batches.filter(b=>b.medicineId===(m?.id||m?.name)).map(b=>`<option value="${esc(b.id)}">${esc(b.batch)} • ${esc(b.expiry||'Expiry नाही')} • ${b.qty} pack</option>`).join('');if(batchSel.options.length===2)batchSel.selectedIndex=1;const h1Default=m?.scheduleH1===true||(m?.scheduleH1===undefined&&String(m?.schedule||'').trim().toUpperCase()==='H1');d.querySelector('.bi-h1').value=h1Default?'yes':'no';calc()});d.querySelectorAll('input,select').forEach(x=>x.addEventListener('input',calc));$('billItems').append(d);calc()};function calc(){let t=0;document.querySelectorAll('.itemrow').forEach(r=>{let mi=db.stockItems[+r.querySelector('.bi-med').value],q=+r.querySelector('.bi-qty').value||0;if(mi){let amt=q*(mi.sell/mi.units);r.querySelector('.bi-amt').value=amt.toFixed(2);t+=amt}});$('billTotal').textContent=money(t);if($('billPaid')&&$('billPayMode').value!=='Partial')$('billPaid').value=$('billPayMode').value==='Credit'?'0':t.toFixed(2)}$('billPayMode').onchange=calc;$('billPaid').addEventListener('input',()=>{if($('billPayMode').value!=='Partial'&&$('billPayMode').value!=='Credit')$('billPayMode').value='Partial'});window.updateBillTypeFields=function(){const vet=String($('billType').value).trim().toLowerCase()==='veterinary';$('custLabel').textContent=vet?'मालकाचे नाव':'रुग्णाचे नाव';$('mobileLabel').textContent=vet?'मालकाचा मोबाईल नंबर':'रुग्णाचा मोबाईल नंबर';$('doctorLabel').textContent=vet?'पशुवैद्याचे नाव':'डॉक्टरांचे नाव';$('addressLabel').textContent=vet?'मालकाचा पत्ता':'रुग्णाचा पत्ता';$('animalField').hidden=!vet;if(!vet)$('animal').value='';$('cust').placeholder=vet?'प्राण्याच्या मालकाचे नाव':'रुग्णाचे नाव';$('doctor').placeholder=vet?'पशुवैद्याचे नाव':'डॉक्टरांचे नाव';}
window.updateBillTypeFields();
$('billType').onchange=window.updateBillTypeFields;
let currentBillType=$('billType').value;
$('billType').addEventListener('change',()=>{
 const nextType=$('billType').value;
 const rows=[...document.querySelectorAll('.itemrow')];
 const hasSelectedMedicine=rows.some(r=>r.querySelector('.bi-med')?.value!==''&&r.querySelector('.bi-med')?.value!=null);
 if(hasSelectedMedicine&&!confirm('बिल प्रकार बदलल्यामुळे निवडलेली औषधे काढली जातील. पुढे जायचे?')){
  $('billType').value=currentBillType;
  updateBillTypeFields();
  return;
 }
 if(rows.length){$('billItems').innerHTML='';rowCount=0;}
 currentBillType=nextType;
 updateBillTypeFields();
 calc();
});$('addBillItem').onclick=addRow;
$('saveBill').onclick=()=>{let lines=[...document.querySelectorAll('.itemrow')].map(r=>{let m=db.stockItems[+r.querySelector('.bi-med').value],q=+r.querySelector('.bi-qty').value||0,b=db.batches.find(x=>x.id===r.querySelector('.bi-batch').value);if(!m||q<1)return null;if(medicineType(m)!==$('billType').value)return alert(m.name+' हे '+(medicineType(m))+' प्रकारचे औषध आहे. बिलाचा प्रकार तपासा.'),null;if(!b)return alert('प्रत्येक औषधासाठी Batch निवडा'),null;return {name:m.name,medicineId:m.id||m.name,batchId:b.id,batch:b.batch,expiry:b.expiry,qty:q,amount:+r.querySelector('.bi-amt').value||0,unitRate:m.sell/m.units,unitsPerPack:m.units,scheduleH1:r.querySelector('.bi-h1')?.value==='yes'}});if(!lines.length||lines.some(x=>!x))return alert('प्रत्येक ओळीत औषध, quantity आणि Batch निवडा. कोणतेही अपूर्ण बिल सेव्ह केलेले नाही.');let needed={};for(const l of lines){let b=db.batches.find(x=>x.id===l.batchId);if(!b)return alert('Batch उपलब्ध नाही.');if(!l.expiry)return alert(l.name+' ची expiry नोंद नाही. Batch तपासून expiry भरा.');{let mt=/^(\d{1,2})\/(\d{4})$/.exec(l.expiry.trim());if(!mt)return alert(l.name+' ची expiry MM/YYYY स्वरूपात भरा.');let mm=+mt[1],yy=+mt[2];if(mm<1||mm>12)return alert(l.name+' ची expiry चुकीची आहे.');if(yy<new Date().getFullYear()||(yy===new Date().getFullYear()&&mm<new Date().getMonth()+1))return alert(l.name+' expired आहे. बिल करता येणार नाही.');}needed[l.batchId]=(needed[l.batchId]||0)+l.qty/l.unitsPerPack;}for(const [id,q] of Object.entries(needed)){let b=db.batches.find(x=>x.id===id);if((+b.qty||0)+1e-9<q)return alert(b.medicine+' / '+b.batch+' साठी stock अपुरा आहे. उपलब्ध: '+b.qty+' pack.');}let total=lines.reduce((a,l)=>a+l.amount,0),paid=Math.max(0,+$('billPaid').value||0);if(paid>total+0.009)return alert('मिळालेली रक्कम बिलाच्या एकूण रकमेपेक्षा जास्त असू शकत नाही.');if(( $('billPayMode').value==='Credit'||$('billPayMode').value==='Partial')&&(!$('cust').value.trim()&&!$('mobile').value.trim()))return alert('उधारी बिलासाठी ग्राहकाचे नाव किंवा मोबाईल आवश्यक आहे.');for(const [id,q] of Object.entries(needed)){let b=db.batches.find(x=>x.id===id);b.qty=+(b.qty-q).toFixed(4);}let b={id:Date.now().toString(),no:'ASM-'+String(db.bills.length+1).padStart(5,'0'),date:new Date().toLocaleString(),type:$('billType').value,customer:$('cust').value,doctor:$('doctor').value,address:$('address').value,mobile:$('mobile').value,animal:$('animal').value,lines,total,paid,due:+(total-paid).toFixed(2),paymentMode:$('billPayMode').value,h1Lines:lines.filter(l=>l.scheduleH1===true||(l.scheduleH1===undefined&&(()=>{let m=db.stockItems.find(x=>(x.id||x.name)===l.medicineId);return m&&String(m.schedule||'').trim().toUpperCase()==='H1'})()))};db.bills.push(b);if(!save()){db.bills.pop();for(const [id,q] of Object.entries(needed)){let batch=db.batches.find(x=>x.id===id);if(batch)batch.qty=+(batch.qty+q).toFixed(4)}return}$('billItems').innerHTML='';rowCount=0;['cust','doctor','address','mobile','animal'].forEach(id=>$(id).value='');$('billTotal').textContent=money(0);$('billPaid').value='0';$('billPayMode').value='Cash';render();alert('बिल सेव्ह झाले: '+b.no+' • बाकी '+money(b.due))};
window.printBill=id=>{let b=db.bills.find(x=>x.id===id);if(!b)return;let w=window.open('','_blank');const printMode=localStorage.getItem(PRINT_KEY)||'a4';const paper=printMode==='thermal'?'80mm auto':printMode==='a5'?'A5':'A4';const pad=printMode==='thermal'?'4mm':'8mm';w.document.write(`<html><head><title>${b.no}</title><style>@page{size:${paper};margin:${pad}}*{box-sizing:border-box}body{font:14px Arial,sans-serif;margin:0;padding:0}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #aaa;padding:8px;text-align:left}</style></head><body><h2>AAISAHEB MEDICAL</h2><p>${b.no} | ${b.date}</p><p>${esc(b.customer)} | ${esc(b.type)}</p><table><tr><th>Medicine</th><th>Qty</th><th>Amount</th></tr>${b.lines.map(l=>`<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${money(l.amount)}</td></tr>`).join('')}</table><h3>Total: ${money(b.total)}</h3><p>Received: ${money(b.paid||b.total)} | Balance: ${money(b.due||0)}</p></body></html>`);w.document.close();w.print()};
function downloadBackup(data,nameSuffix=''){let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='AAISAHEB-MEDICAL-BACKUP-'+new Date().toISOString().slice(0,10)+nameSuffix+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}$('export').onclick=()=>{downloadBackup({...db,_backupInfo:{app:'AAISAHEB MEDICAL',format:1,createdAt:new Date().toISOString()}});$('backupMsg').textContent='Backup डाउनलोड सुरू झाला. फाईल Downloads मध्ये आहे का ते तपासा.'};$('restoreFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let d=JSON.parse(await f.text());for(const k of ['medicines','suppliers','purchases','bills'])if(!Array.isArray(d[k]))throw Error('invalid '+k);for(const [key,arr] of Object.entries({medicines:d.medicines,suppliers:d.suppliers,purchases:d.purchases,bills:d.bills}))if(arr.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('invalid records');if(!confirm('Restore करण्यापूर्वी सध्याच्या मोबाईलमधील डेटाचा सुरक्षा Backup डाउनलोड करू का?'))return;downloadBackup(db,'-BEFORE-RESTORE');if(!confirm('आता निवडलेला Backup restore करून सध्याचा डेटा बदलायचा का? आधीचा Backup डाउनलोड झाला आहे याची खात्री करा.'))return;let clean={medicines:d.medicines,stockItems:Array.isArray(d.stockItems)?d.stockItems:d.medicines.map(m=>({...m,id:m.id||m.name,source:'Medicine Master'})),suppliers:d.suppliers,purchases:d.purchases,bills:d.bills,batches:Array.isArray(d.batches)?d.batches:[],adjustments:Array.isArray(d.adjustments)?d.adjustments:[],salesReturns:Array.isArray(d.salesReturns)?d.salesReturns:[],purchaseReturns:Array.isArray(d.purchaseReturns)?d.purchaseReturns:[],auditLog:Array.isArray(d.auditLog)?d.auditLog:[],supplierPayments:Array.isArray(d.supplierPayments)?d.supplierPayments:[],customerPayments:Array.isArray(d.customerPayments)?d.customerPayments:[],refillReminders:Array.isArray(d.refillReminders)?d.refillReminders:[]};let previous=db;db=clean;if(!save()){db=previous;return}render();$('backupMsg').textContent='Restore पूर्ण. बिल, औषधे, Supplier आणि Purchase नोंदी तपासा.'}catch{alert('ही वैध AAISAHEB backup फाईल नाही. सध्याचा डेटा बदललेला नाही.')}finally{e.target.value=''}};
$('medSearch').oninput=()=>{let q=$('medSearch').value.toLowerCase();[...$('medList').children].forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q))};
function smartNormalize(value){return String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function editDistance(a,b){const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const cost=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
function smartMedicineScore(query,medicine){const q=smartNormalize(query),parts=[medicine.name,medicine.company,medicine.salt].map(smartNormalize).filter(Boolean),hay=parts.join(' ');if(!q||!hay)return 0;if(hay.includes(q))return 100+q.length;const words=[...new Set(hay.split(' '))],tokens=q.split(' ');let score=0;for(const token of tokens){if(!token)continue;if(words.some(w=>w===token))score+=12;else if(words.some(w=>w.startsWith(token)))score+=8;else if(token.length>=4&&words.some(w=>Math.abs(w.length-token.length)<=2&&editDistance(token,w)<=(token.length>=7?2:1)))score+=4;else return 0}return score}
function renderStockInsights(){const box=$('stockInsights');if(!box)return;const now=new Date(),items=db.batches.map(b=>{const m=/^([0-9]{1,2})\/([0-9]{4})$/.exec(String(b.expiry||'').trim());if(!m)return {...b,days:null};const end=new Date(+m[2],+m[1],0,23,59,59);return {...b,days:Math.floor((end-now)/86400000)}});const expired=items.filter(x=>x.days!==null&&x.days<0),soon=items.filter(x=>x.days!==null&&x.days>=0&&x.days<=90).sort((a,b)=>a.days-b.days),unknown=items.filter(x=>x.days===null),packs=db.batches.reduce((n,b)=>n+(+b.qty||0),0);const list=(arr)=>arr.slice(0,5).map(x=>'<li>'+esc(x.medicine)+' • Batch '+esc(x.batch)+' • '+esc(x.expiry||'Expiry नाही')+'</li>').join('')||'<li>काही नोंदी नाहीत.</li>';box.innerHTML='<div class="grid"><div class="medicine-result"><b>एकूण Stock</b><div class="stat">'+packs.toFixed(2)+' packs</div></div><div class="medicine-result"><b>Expired batches</b><div class="stat">'+expired.length+'</div></div><div class="medicine-result"><b>पुढील 90 दिवस</b><div class="stat">'+soon.length+'</div><div class="muted">Expiry जवळ</div></div><div class="medicine-result"><b>Expiry नोंद नाही</b><div class="stat">'+unknown.length+'</div><div class="muted">तपासणी आवश्यक</div></div></div><details '+(expired.length?'open':'')+'><summary>Expired batches ('+expired.length+')</summary><ul>'+list(expired)+'</ul></details><details><summary>90 दिवसांत Expiry ('+soon.length+')</summary><ul>'+list(soon)+'</ul></details><details><summary>Expiry तपासता न आलेले ('+unknown.length+')</summary><ul>'+list(unknown)+'</ul></details>'}
function renderHomeMedicineSearch(){const q=($('homeMedicineSearch').value||'').trim(),box=$('homeMedicineResults');if(!q){box.innerHTML='<p class="muted">औषधाचे नाव, कंपनी किंवा Composition टाइप करा. थोडे spelling चुकले तरी शोधण्याचा प्रयत्न होईल.</p>';return}const map=new Map();for(const m of [...db.medicines,...db.stockItems]){const key=String(m.name||'').trim().toLowerCase();if(!key)continue;const old=map.get(key)||{};map.set(key,{...old,...m,master:old.master||db.medicines.find(x=>String(x.name||'').trim().toLowerCase()===key)||null})}const matches=[...map.values()].map(m=>({m,score:smartMedicineScore(q,{...m,salt:m.salt||m.master?.salt,company:m.company||m.master?.company})})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||String(a.m.name).localeCompare(String(b.m.name))).slice(0,30);box.innerHTML=matches.map(({m})=>{const master=m.master||db.medicines.find(x=>String(x.name||'').toLowerCase()===String(m.name||'').toLowerCase()),stock=db.batches.filter(b=>b.medicineId===(m.id||m.name)).reduce((sum,b)=>sum+(+b.qty||0),0);return '<div class="medicine-result"><strong>'+esc(m.name)+'</strong><div class="composition">Composition: '+esc(master?.salt||m.salt||'नोंद उपलब्ध नाही')+'</div><div class="muted">Company: '+esc(master?.company||m.company||'—')+' • प्रकार: '+esc(m.type||master?.type||'नोंद नाही')+' • Stock: '+stock+' pack</div></div>'}).join('')||'<p class="muted">जुळणारे औषध सापडले नाही. नावाचे spelling किंवा Composition तपासा.</p>'}
$('homeMedicineSearch').addEventListener('input',renderHomeMedicineSearch);$('stockSearch').oninput=()=>{let q=$('stockSearch').value.toLowerCase();[...$('stockList').querySelectorAll('tr')].forEach((x,i)=>{if(i)x.hidden=!x.textContent.toLowerCase().includes(q)})};$('billSearch').oninput=()=>{let q=$('billSearch').value.toLowerCase();[...$('billList').children].forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q))};$('pDate').value=new Date().toISOString().slice(0,10);render();addRow();

// Additional ledgers: stock adjustment, customer return, purchase return and daily sales.
for(const k of ['adjustments','salesReturns','purchaseReturns'])if(!Array.isArray(db[k]))db[k]=[];
function fillBatchSelect(id){const el=$(id);if(!el)return;el.innerHTML='<option value="">Batch निवडा</option>'+db.batches.map(b=>`<option value="${esc(b.id)}">${esc(b.medicine)} • ${esc(b.batch)} • ${esc(b.expiry||'')}</option>`).join('')}
function fillReturnBills(){const el=$('rBill');if(!el)return;el.innerHTML='<option value="">बिल निवडा</option>'+db.bills.filter(b=>!b.cancelled).map(b=>`<option value="${esc(b.id)}">${esc(b.no)} • ${esc(b.customer)} • ${money(b.total)}</option>`).join('')}
function fillReturnLines(){const bill=db.bills.find(b=>b.id===$('rBill').value);$('rLine').innerHTML='<option value="">औषध निवडा</option>'+(bill?.lines||[]).map((l,i)=>`<option value="${i}">${esc(l.name)} • ${esc(l.batch)} • Qty ${l.qty}</option>`).join('')}
function renderLedgers(){fillBatchSelect('aBatch');fillBatchSelect('prBatch');fillReturnBills();$('adjustList').innerHTML=db.adjustments.slice().reverse().map(x=>`<p>${esc(x.date)} • ${esc(x.medicine)} / ${esc(x.batch)} • -${x.qty} pack • ${esc(x.reason)}</p>`).join('');$('returnList').innerHTML=db.salesReturns.slice().reverse().map(x=>`<p>${esc(x.date)} • ${esc(x.billNo)} • ${esc(x.medicine)} • ${x.qty} units • ${money(x.amount)}</p>`).join('')}
$('saveAdjust').onclick=()=>{const b=db.batches.find(x=>x.id===$('aBatch').value),q=+$('aQty').value;if(!b||!(q>0))return alert('Batch आणि योग्य quantity निवडा.');if((+b.qty||0)<q)return alert('उपलब्ध stock पेक्षा जास्त adjustment करता येणार नाही.');if(!confirm(`${b.medicine} ${b.batch} मधून ${q} pack कमी करायचे?`))return;b.qty=+(b.qty-q).toFixed(4);db.adjustments.push({date:new Date().toLocaleString(),batchId:b.id,medicine:b.medicine,batch:b.batch,qty:q,reason:$('aReason').value});if(!save())return;render();renderLedgers();alert('Stock adjustment नोंदवले.')};
$('rBill').onchange=fillReturnLines;
$('saveReturn').onclick=()=>{const bill=db.bills.find(b=>b.id===$('rBill').value),idx=+$('rLine').value,line=bill?.lines?.[idx],q=+$('rQty').value;if(!bill||!line||!(q>0))return alert('मूळ बिल, औषध आणि quantity निवडा.');const already=db.salesReturns.filter(x=>x.billId===bill.id&&x.lineIndex===idx).reduce((a,x)=>a+x.qty,0);if(already+q>line.qty)return alert('मूळ बिलातील उरलेल्या quantity पेक्षा जास्त return घेता येणार नाही.');const med=db.stockItems.find(m=>(m.id||m.name)===line.medicineId),batch=db.batches.find(b=>b.id===line.batchId);if(!med||!batch)return alert('मूळ Batch किंवा Medicine सापडत नाही.');let exp=/^(\d{1,2})\/(\d{4})$/.exec(String(line.expiry||''));let expired=!exp||+exp[1]<1||+exp[1]>12||(+exp[2]<new Date().getFullYear()||(+exp[2]===new Date().getFullYear()&&+exp[1]<new Date().getMonth()+1));const amount=+(line.amount*(q/line.qty)).toFixed(2);if(!confirm(expired?'हा माल expired/expiry अज्ञात आहे. तो saleable stock मध्ये परत जाणार नाही. Return record करायचा?':'परत आलेला माल saleable stock मध्ये पुन्हा जोडायचा?'))return;if(!expired)batch.qty=+((+batch.qty||0)+q/(line.unitsPerPack||med.units||1)).toFixed(4);db.salesReturns.push({date:new Date().toLocaleString(),billId:bill.id,billNo:bill.no,lineIndex:idx,medicine:line.name,batch:line.batch,qty:q,amount,reason:$('rReason').value,restocked:!expired});if(!save())return;render();renderLedgers();alert('Customer return नोंदवला.')};
$('savePR').onclick=()=>{const b=db.batches.find(x=>x.id===$('prBatch').value),q=+$('prQty').value;if(!b||!(q>0))return alert('Batch आणि quantity निवडा.');if((+b.qty||0)<q)return alert('उपलब्ध stock पेक्षा जास्त return करता येणार नाही.');if(!confirm(`${b.medicine} ${b.batch} चे ${q} pack supplier ला परत करायचे?`))return;const sources=db.purchases.filter(p=>p.medicine===b.medicine&&p.batch===b.batch&&(!b.expiry||p.expiry===b.expiry));let src=sources.slice().reverse()[0];const choices=[...new Set(sources.slice().reverse().map(p=>`${p.supplierId||p.supplier||''}|${p.bill||'—'}|${p.date||''}`))];if(choices.length>1){const labels=choices.map(k=>{const [sid,bill,date]=k.split('|');const p=sources.slice().reverse().find(x=>`${x.supplierId||x.supplier||''}|${x.bill||'—'}|${x.date||''}`===k);return `${p?.supplier||sid||'Supplier नोंद नाही'} • Bill ${bill} • ${date||'Date नाही'}`});const choice=prompt('हा Batch अनेक खरेदी नोंदी/बिलांमध्ये आहे. योग्य Supplier चे बिल निवडा; Return त्याच बिलाच्या दराने मोजला जाईल.\n'+labels.map((x,i)=>`${i+1}. ${x}`).join('\n'),'1');if(choice===null)return;const n=Number(choice);if(!Number.isInteger(n)||n<1||n>choices.length)return alert('योग्य बिल क्रमांक निवडा.');const chosen=choices[n-1];src=sources.slice().reverse().find(p=>`${p.supplierId||p.supplier||''}|${p.bill||'—'}|${p.date||''}`===chosen)}const rate=+(src?.rate??b.rate??0);const supplierId=String(src?.supplierId||b.supplierId||src?.supplier||b.supplier||'');const supplier=String(src?.supplier||b.supplier||'');b.qty=+(b.qty-q).toFixed(4);db.purchaseReturns.push({date:new Date().toLocaleString(),batchId:b.id,medicine:b.medicine,batch:b.batch,qty:q,supplierId,supplier,creditAmount:+(q*rate).toFixed(2),reason:$('prReason').value});if(!save())return;render();renderLedgers();alert('Purchase return नोंदवला. Supplier account मध्ये credit लागू झाला.')};
// Supplier credit ledger: purchases grouped by supplier invoice, payments reduce outstanding.
if(!Array.isArray(db.supplierPayments))db.supplierPayments=[];
function supplierKey(p){return String(p.supplierId||p.supplier||'').trim()}
function supplierPurchaseTotal(p){return Math.max(0,(+p.qty||0)*(+p.rate||0)-(+p.paidAtPurchase||0))}
function supplierGroups(){const map=new Map();for(const p of db.purchases){const name=String(p.supplier||'').trim()||'Supplier नोंद नाही';const key=supplierKey(p)||name;const inv=String(p.bill||'').trim()||('NO-BILL-'+String(p.date||'')+'-'+name);const gk=key+'|'+inv;let g=map.get(gk);if(!g){g={key,supplier:name,bill:p.bill||'—',date:p.date||'',total:0,billed:0,paidAtPurchase:0};map.set(gk,g)}g.billed+=(+p.qty||0)*(+p.rate||0);g.paidAtPurchase+=(+p.paidAtPurchase||0);g.total+=supplierPurchaseTotal(p)}return [...map.values()]}
function renderSupplierLedger(){const groups=supplierGroups(),paidBy=new Map();for(const x of db.supplierPayments){const k=String(x.supplierId||x.supplier||'');paidBy.set(k,(paidBy.get(k)||0)+(+x.amount||0))}const dueBy=new Map();for(const g of groups){dueBy.set(g.key,(dueBy.get(g.key)||0)+g.total)}const returnBy=new Map();for(const r of db.purchaseReturns||[]){const k=String(r.supplierId||r.supplier||'');if(k)returnBy.set(k,(returnBy.get(k)||0)+(+r.creditAmount||0))}const names=new Map();for(const g of groups)names.set(g.key,g.supplier);for(const s of db.suppliers){const k=String(s.id||s.name);if(!names.has(k))names.set(k,s.name)}for(const x of db.supplierPayments){const k=String(x.supplierId||x.supplier||'');if(!names.has(k))names.set(k,x.supplier||k)}const keys=new Set([...names.keys(),...dueBy.keys(),...paidBy.keys(),...returnBy.keys()]);let totalDue=0,totalPaid=0,totalReturns=0;const rows=[...keys].map(k=>{const billed=dueBy.get(k)||0,paid=paidBy.get(k)||0,returns=returnBy.get(k)||0,due=billed-paid-returns;totalDue+=billed;totalPaid+=paid;totalReturns+=returns;return {k,name:names.get(k)||k,billed,paid,returns,due}}).sort((a,b)=>a.name.localeCompare(b.name));const totalOutstanding=rows.reduce((a,r)=>a+r.due,0);$('supplierLedger').innerHTML=`<div class="grid"><div class="panel"><div class="muted">खरेदी उधारी</div><div class="stat">${money(totalDue)}</div></div><div class="panel"><div class="muted">एकूण पेमेंट</div><div class="stat">${money(totalPaid)}</div></div><div class="panel"><div class="muted">एकूण बाकी (Return वजा करून)</div><div class="stat" style="color:${totalOutstanding>0?'#b91c1c':'#166534'}">${money(totalOutstanding)}</div></div></div>`+rows.map(r=>`<div class="panel"><b>${esc(r.name)}</b><p class="muted">खरेदी: ${money(r.billed)} • पेमेंट: ${money(r.paid)} • Purchase Return: ${money(r.returns)}</p><div class="right"><b>बाकी: ${money(r.due)}</b></div><details><summary>Invoice तपशील</summary>${groups.filter(g=>g.key===r.k).map(g=>`<p>${esc(g.date)} • Bill: ${esc(g.bill)} • खरेदी ${money(g.billed||g.total)} • आधी भरले ${money(g.paidAtPurchase||0)} • बाकी ${money(g.total)}</p>`).join('')||'<p class="muted">खरेदी नोंद नाही.</p>'}</details></div>`).join('')||'<p class="muted">Supplier ledger उपलब्ध नाही.</p>';$('supplierPaymentHistory').innerHTML=db.supplierPayments.slice().reverse().map(x=>`<div class="panel"><b>${esc(x.supplier)}</b><p>${esc(x.date)} • ${esc(x.mode)} • ${money(x.amount)}</p><p class="muted">${esc(x.ref||'')} ${esc(x.note||'')}</p></div>`).join('')||'<p class="muted">Payment नोंद नाही.</p>'}
if($('payDate'))$('payDate').value=new Date().toISOString().slice(0,10);
if($('saveSupplierPayment'))$('saveSupplierPayment').onclick=()=>{const id=$('paySupplier').value,s=db.suppliers.find(x=>String(x.id||x.name)===id),amount=+$('payAmount').value;if(!s)return alert('Supplier निवडा.');if(!(amount>0))return alert('Payment रक्कम योग्य भरा.');const supplierPurchases=supplierGroups().filter(g=>g.key===id||g.supplier===s.name).reduce((a,g)=>a+g.total,0);const supplierReturns=(db.purchaseReturns||[]).filter(x=>String(x.supplierId||x.supplier)===id||x.supplier===s.name).reduce((a,x)=>a+(+x.creditAmount||0),0);const supplierPaymentsTotal=db.supplierPayments.filter(x=>String(x.supplierId||x.supplier)===id||x.supplier===s.name).reduce((a,x)=>a+(+x.amount||0),0);const current=supplierPurchases-supplierReturns-supplierPaymentsTotal;if(amount>current+0.009&&!confirm('ही रक्कम सध्याच्या बाकीपेक्षा जास्त आहे. Advance payment म्हणून नोंदवायची?'))return;db.supplierPayments.push({id:'spay-'+Date.now(),supplierId:id,supplier:s.name,date:$('payDate').value||new Date().toISOString().slice(0,10),amount:+amount.toFixed(2),mode:$('payMode').value,ref:$('payRef').value.trim(),note:$('payNote').value.trim(),createdAt:new Date().toISOString()});if(!save())return;$('payAmount').value='';$('payRef').value='';$('payNote').value='';render();alert('Supplier payment नोंदवले. बाकी हिशेब अपडेट झाला.')};
// Customer credit ledger: bill dues and receipts are tracked separately from supplier ledger.
if(!Array.isArray(db.customerPayments))db.customerPayments=[];
function customerKey(x){return String(x.mobile||'').trim()||String(x.customer||'').trim().toLowerCase()}
function customerGroups(){const map=new Map();for(const b of db.bills){if(b.cancelled)continue;const returned=(db.salesReturns||[]).filter(r=>r.billId===b.id).reduce((a,r)=>a+(+r.amount||0),0);const due=Math.max(0,(Number.isFinite(+b.due)?+b.due:0)-returned);if(!due)continue;const key=customerKey(b);if(!key)continue;let g=map.get(key);if(!g){g={key,name:b.customer||'नाव नाही',mobile:b.mobile||'',billed:0,due:0,bills:[]};map.set(key,g)}g.billed+=(+b.total||0);g.due+=due;g.bills.push({...b,ledgerDue:due,returned})}return [...map.values()]}
function renderCustomerLedger(){const groups=customerGroups(),paid=new Map();for(const x of db.customerPayments){const k=String(x.customerKey||'');paid.set(k,(paid.get(k)||0)+(+x.amount||0))}const all=new Map();for(const g of groups)all.set(g.key,{...g,paid:paid.get(g.key)||0});for(const x of db.customerPayments){const k=String(x.customerKey||'');if(!all.has(k))all.set(k,{key:k,name:x.customer||'ग्राहक',mobile:x.mobile||'',billed:0,due:0,bills:[],paid:0});all.get(k).paid+=0}let rows=[...all.values()].map(g=>({...g,balance:g.due-g.paid})).sort((a,b)=>a.name.localeCompare(b.name));let outstanding=rows.reduce((a,x)=>a+x.balance,0);$('customerLedgerList').innerHTML=`<div class="grid"><div class="panel"><div class="muted">ग्राहक उधारी</div><div class="stat">${money(rows.reduce((a,x)=>a+x.due,0))}</div></div><div class="panel"><div class="muted">वसूल पेमेंट</div><div class="stat">${money(db.customerPayments.reduce((a,x)=>a+(+x.amount||0),0))}</div></div><div class="panel"><div class="muted">बाकी वसुली</div><div class="stat" style="color:${outstanding>0?'#b91c1c':'#166534'}">${money(outstanding)}</div></div></div>`+rows.map(g=>`<div class="panel"><b>${esc(g.name)}</b><p class="muted">${esc(g.mobile)} • बिल बाकी: ${money(g.due)} • जमा: ${money(g.paid)}</p><div class="right"><b>सध्याची बाकी: ${money(g.balance)}</b></div><details><summary>बिल तपशील</summary>${g.bills.map(b=>`<p>${esc(b.no)} • ${esc(b.date)} • बिल ${money(b.total)} • Return ${money(b.returned||0)} • बाकी ${money(b.ledgerDue??b.due)}</p>`).join('')||'<p>बिल तपशील उपलब्ध नाही.</p>'}</details></div>`).join('')||'<p class="muted">ग्राहक उधारी नोंद नाही.</p>';
const select=$('custPayCustomer');if(select){select.innerHTML='<option value="">ग्राहक निवडा</option>'+rows.filter(x=>x.balance>0).map(x=>`<option value="${esc(x.key)}">${esc(x.name)} • ${esc(x.mobile)} • बाकी ${money(x.balance)}</option>`).join('')}
$('customerPaymentHistory').innerHTML=db.customerPayments.slice().reverse().map(x=>`<div class="panel"><b>${esc(x.customer)}</b><p>${esc(x.date)} • ${esc(x.mode)} • ${money(x.amount)}</p><p class="muted">${esc(x.ref||'')} ${esc(x.note||'')}</p></div>`).join('')||'<p class="muted">पेमेंट नोंद नाही.</p>'}
if($('custPayDate'))$('custPayDate').value=new Date().toISOString().slice(0,10);
if($('saveCustomerPayment'))$('saveCustomerPayment').onclick=()=>{const key=$('custPayCustomer').value,amount=+$('custPayAmount').value;if(!key)return alert('ग्राहक निवडा.');if(!(amount>0))return alert('पेमेंट रक्कम भरा.');const g=customerGroups().find(x=>x.key===key);const already=db.customerPayments.filter(x=>x.customerKey===key).reduce((a,x)=>a+(+x.amount||0),0);const balance=(g?.due||0)-already;if(amount>balance+0.009&&!confirm('ही रक्कम बाकीपेक्षा जास्त आहे. Advance म्हणून नोंदवायची?'))return;db.customerPayments.push({id:'cpay-'+Date.now(),customerKey:key,customer:g?.name||'ग्राहक',mobile:g?.mobile||'',date:$('custPayDate').value||new Date().toISOString().slice(0,10),amount:+amount.toFixed(2),mode:$('custPayMode').value,ref:$('custPayRef').value.trim(),note:$('custPayNote').value.trim(),createdAt:new Date().toISOString()});if(!save())return;$('custPayAmount').value='';$('custPayRef').value='';$('custPayNote').value='';render();alert('ग्राहक पेमेंट सेव्ह झाले. बाकी अपडेट झाली.')};
function showDailyReport(){const d=$('reportDate').value;const bills=db.bills.filter(b=>{if(b.cancelled)return false;const raw=String(b.date||'');if(/^\d{4}-\d{2}-\d{2}/.test(raw))return raw.slice(0,10)===d;const m=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?`${m[3]}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`===d:false;});const total=bills.reduce((a,b)=>a+(+b.total||0),0);const count=bills.length;$('reportResult').innerHTML=`<p>बिले: <b>${count}</b></p><p>एकूण विक्री: <b>${money(total)}</b></p><p class="muted">हा प्राथमिक sales total आहे. Cash/UPI विभागणी व अचूक profit अद्याप उपलब्ध नाही.</p>`}
$('refreshReport').onclick=showDailyReport;$('reportDate').value=new Date().toISOString().slice(0,10);
const oldRender=render;render=function(){oldRender();renderLedgers();if($('customerLedgerList'))renderCustomerLedger()};

// H1 sales register and bill audit trail (local device record).
if(!Array.isArray(db.auditLog))db.auditLog=[];
function renderH1AndAudit(){
 const entries=[];
 for(const bill of db.bills){if(bill.cancelled)continue;for(const line of (bill.h1Lines||[])){entries.push({billNo:bill.no,date:bill.date,patient:bill.customer||'',doctor:bill.doctor||'',address:bill.address||'',medicine:line.name,quantity:line.qty,batch:line.batch||''})}}
 const q=($('h1Search')?.value||'').toLowerCase();
 $('h1List').innerHTML=entries.filter(x=>Object.values(x).join(' ').toLowerCase().includes(q)).reverse().map(x=>`<div class="panel"><b>${esc(x.date)} • ${esc(x.billNo)}</b><p>Patient: ${esc(x.patient)} | Prescriber: ${esc(x.doctor)} | Address: ${esc(x.address)}</p><p>Medicine: ${esc(x.medicine)} | Qty: ${x.quantity} | Batch: ${esc(x.batch)}</p></div>`).join('')||'<p class="muted">H1 विक्री नोंद उपलब्ध नाही.</p>';
 $('auditList').innerHTML=db.auditLog.slice().reverse().map(x=>`<p>${esc(x.date)} • ${esc(x.billNo)} • ${esc(x.action)} • ${esc(x.details||'')}</p>`).join('')||'<p class="muted">बदल / रद्द नोंद नाही.</p>';
}
$('h1Search').oninput=renderH1AndAudit;
const priorRenderForAudit=render;render=function(){priorRenderForAudit();renderH1AndAudit()};
window.cancelBill=id=>{
 const b=db.bills.find(x=>x.id===id);if(!b||b.cancelled)return;
 if(!confirm(`${b.no} रद्द करायचे? उपलब्ध आणि न-expired Batch मध्ये विकलेला stock परत जोडला जाईल.`))return;
 for(const l of b.lines||[]){const batch=db.batches.find(x=>x.id===l.batchId);if(!batch)continue;const exp=/^(\d{1,2})\/(\d{4})$/.exec(String(l.expiry||''));const expired=!exp||+exp[1]<1||+exp[1]>12||(+exp[2]<new Date().getFullYear()||(+exp[2]===new Date().getFullYear()&&+exp[1]<new Date().getMonth()+1));if(!expired)batch.qty=+((+batch.qty||0)+l.qty/(l.unitsPerPack||1)).toFixed(4)}
 b.cancelled=true;b.cancelledAt=new Date().toLocaleString();db.auditLog.push({date:b.cancelledAt,billNo:b.no,action:'Bill Cancelled',details:'बिल रद्द; वैध batch stock restore केले'});if(!save())return;render();alert('बिल रद्द झाले. इतिहास कायम ठेवला आहे.');
};
window.editBillDetails=id=>{
 const b=db.bills.find(x=>x.id===id);if(!b||b.cancelled)return;
 const customer=prompt('ग्राहक / मालकाचे नाव',b.customer||'');if(customer===null)return;
 const doctor=prompt('डॉक्टर / पशुवैद्याचे नाव',b.doctor||'');if(doctor===null)return;
 const address=prompt('पत्ता',b.address||'');if(address===null)return;
 const before=`नाव: ${b.customer||''}, डॉक्टर: ${b.doctor||''}, पत्ता: ${b.address||''}`;
 b.customer=customer;b.doctor=doctor;b.address=address;
 db.auditLog.push({date:new Date().toLocaleString(),billNo:b.no,action:'Bill Details Edited',details:before+' → नाव: '+customer+', डॉक्टर: '+doctor+', पत्ता: '+address});
 if(!save())return;render();alert('बिलातील ग्राहक तपशील बदलले. बदलाची नोंद ठेवली आहे.');
};
// Add controls to each bill history card without changing its original invoice data.
const historyRender=render;render=function(){historyRender();document.querySelectorAll('#billList .panel').forEach((card)=>{const title=card.querySelector('b')?.textContent||'';const bill=db.bills.find(x=>title.startsWith(x.no+' — '));if(!bill)return;const actions=document.createElement('div');actions.className='actions';actions.innerHTML=bill.cancelled?'<span class="muted">CANCELLED</span>':`<button class="secondary" onclick="editBillDetails('${bill.id}')">तपशील Edit</button><button class="danger" onclick="cancelBill('${bill.id}')">बिल Cancel</button>`;card.append(actions)})};


// Device-local PIN lock and print layout preference. PIN hash uses PBKDF2 via Web Crypto.
const PIN_KEY='aaisaheb-medical-pin-v1', PRINT_KEY='aaisaheb-medical-print-v1';
function pinOverlay(){let el=document.getElementById('pinGate');if(el)return el;el=document.createElement('div');el.id='pinGate';el.style.cssText='position:fixed;inset:0;background:#f4f7f4;z-index:9999;display:none;align-items:center;justify-content:center;padding:20px';el.innerHTML='<div style="background:white;padding:24px;border-radius:14px;max-width:360px;width:100%;box-shadow:0 8px 30px #0002"><h2>AAISAHEB MEDICAL</h2><p id="gateText">PIN टाका</p><input id="gatePin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" placeholder="4 ते 8 अंक"><button id="gateUnlock" class="primary" style="width:100%;margin-top:12px">Unlock</button><p id="gateError" class="muted"></p></div>';document.body.append(el);el.querySelector('#gateUnlock').addEventListener('click',unlockApp);el.querySelector('#gatePin').addEventListener('keydown',e=>{if(e.key==='Enter')unlockApp()});return el}
async function derivePin(pin,salt){const enc=new TextEncoder();const key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:120000,hash:'SHA-256'},key,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function toHex(n=16){const a=crypto.getRandomValues(new Uint8Array(n));return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function setPin(){const a=$('newPin').value,b=$('confirmPin').value;if(!/^\d{4,8}$/.test(a)||a!==b)return alert('4 ते 8 अंकांचा समान PIN दोनदा भरा.');if(!crypto?.subtle)return alert('या browser मध्ये सुरक्षित PIN सुविधा उपलब्ध नाही. HTTPS वर उघडा.');const salt=toHex();const hash=await derivePin(a,salt);localStorage.setItem(PIN_KEY,JSON.stringify({salt,hash}));$('newPin').value=$('confirmPin').value='';$('pinStatus').textContent='PIN सेट झाला. हा PIN फक्त या मोबाईलच्या browser साठी आहे.';}
function lockApp(){const gate=pinOverlay();gate.style.display='flex';$('gatePin').value='';$('gateError').textContent='';$('gatePin').focus()}
async function unlockApp(){let saved;try{saved=JSON.parse(localStorage.getItem(PIN_KEY)||'null')}catch{};if(!saved){$('gateError').textContent='PIN सेट केलेला नाही. Settings मध्ये जाऊन PIN सेट करा.';return}const got=await derivePin($('gatePin').value,saved.salt);if(got===saved.hash){$('pinGate').style.display='none';sessionStorage.setItem('aaisaheb-unlocked','1')}else{$('gateError').textContent='PIN चुकीचा आहे.';$('gatePin').value=''}}
$('savePin').onclick=setPin;$('lockNow').onclick=lockApp;if(localStorage.getItem(PIN_KEY)&&sessionStorage.getItem('aaisaheb-unlocked')!=='1')lockApp();
$('printSize').value=localStorage.getItem(PRINT_KEY)||'a4';$('savePrint').onclick=()=>{localStorage.setItem(PRINT_KEY,$('printSize').value);alert('Print size सेव्ह झाला. पुढील print मध्ये लागू होईल.')};


// Medicine refill reminder: app alerts the shop owner; WhatsApp is manually sent.
function refillDateAdd(dateText,days){const d=new Date(dateText+'T12:00:00');d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function refillToday(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function refillDateLabel(value){if(!value)return '—';const p=value.split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:value}
function renderRefillReminders(){
 const today=refillToday(),pending=db.refillReminders.filter(x=>x.status!=='done').sort((a,b)=>String(a.reminderDate).localeCompare(String(b.reminderDate))),due=pending.filter(x=>String(x.reminderDate||'')<=today);
 const home=$('refillDueHome');
 if(home)home.innerHTML=due.length?'<p><b>आज / बाकी Reminder: '+due.length+'</b></p>'+due.slice(0,5).map(x=>'<div class="medicine-result"><b>'+esc(x.customer)+'</b><div>'+esc(x.medicine)+'</div><div class="muted">'+esc(x.mobile)+' • Reminder: '+refillDateLabel(x.reminderDate)+'</div><button class="secondary" data-refill-wa="'+esc(x.id)+'">WhatsApp मेसेज</button></div>').join(''):'<p class="muted">आज कोणताही Refill Reminder नाही.</p>';
 const list=$('refillReminderList');
 if(list)list.innerHTML=pending.map(x=>'<div class="panel"><b>'+esc(x.customer)+'</b><p>'+esc(x.medicine)+'</p><p class="muted">WhatsApp: '+esc(x.mobile)+' • दिले: '+refillDateLabel(x.startDate)+' • '+esc(x.days)+' दिवस • Reminder: '+refillDateLabel(x.reminderDate)+'</p><div class="actions"><button class="primary" data-refill-wa="'+esc(x.id)+'">WhatsApp मेसेज</button><button class="secondary" data-refill-done="'+esc(x.id)+'">Done</button></div></div>').join('')||'<p class="muted">सध्या Pending Reminder नाही.</p>';
 document.querySelectorAll('[data-refill-wa]').forEach(b=>b.onclick=()=>window.sendRefillWhatsApp(b.dataset.refillWa));
 document.querySelectorAll('[data-refill-done]').forEach(b=>b.onclick=()=>window.completeRefillReminder(b.dataset.refillDone));
 const count=$('refillPendingCount');if(count)count.textContent='Pending: '+pending.length+' • आज / बाकी: '+due.length;
}
window.sendRefillWhatsApp=id=>{const r=db.refillReminders.find(x=>x.id===id);if(!r)return;let phone=String(r.mobile||'').replace(/\D/g,'');if(phone.length===10)phone='91'+phone;if(phone.length!==12||!phone.startsWith('91'))return alert('WhatsApp साठी 10 अंकी भारतीय मोबाईल नंबर तपासा.');const message='नमस्कार '+r.customer+' जी 🙏\n\nआपण आमच्याकडून घेतलेल्या '+r.medicine+' या औषधांचा स्टॉक आता संपत आला असेल.\n\nकृपया औषधे संपण्यापूर्वी पुन्हा घेऊन जावीत. 😊\n\nआपल्या सेवेसाठी सदैव तत्पर!\n\nआईसाहेब मेडिकल\nरेणापूर फाटा, रेणापूर';window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(message),'_blank')};
window.completeRefillReminder=id=>{const r=db.refillReminders.find(x=>x.id===id);if(!r)return;if(!confirm('हा Reminder पूर्ण झाला असे नोंदवायचे?'))return;r.status='done';r.completedAt=new Date().toISOString();if(!save())return;render()};
if($('refillStartDate'))$('refillStartDate').value=refillToday();
function updateRefillPreview(){const start=$('refillStartDate')?.value,days=+$('refillDays')?.value||0;if(!start||days<1){if($('refillPreview'))$('refillPreview').textContent='';return}const reminder=refillDateAdd(start,Math.max(0,days-3));if($('refillPreview'))$('refillPreview').textContent='Reminder तारीख: '+refillDateLabel(reminder)+' (औषधे संपण्याच्या 3 दिवस आधी)'}
['refillStartDate','refillDays'].forEach(id=>$(id)?.addEventListener('input',updateRefillPreview));
if($('saveRefillReminder'))$('saveRefillReminder').onclick=()=>{const customer=$('refillCustomer').value.trim(),mobile=$('refillMobile').value.trim(),medicine=$('refillMedicine').value.trim(),startDate=$('refillStartDate').value,days=+$('refillDays').value;if(!customer||!mobile||!medicine||!startDate||!Number.isInteger(days)||days<1)return alert('ग्राहकाचे नाव, मोबाईल, गोळीचे नाव, सुरुवातीची तारीख आणि दिवस भरा.');const digits=mobile.replace(/\D/g,'');if(!(digits.length===10||(digits.length===12&&digits.startsWith('91'))))return alert('भारतीय मोबाईल नंबर 10 अंकांचा किंवा +91 सहित 12 अंकांचा भरा.');const reminderDate=refillDateAdd(startDate,Math.max(0,days-3));db.refillReminders.push({id:'refill-'+Date.now()+'-'+Math.random().toString(16).slice(2),customer,mobile:digits.length===12?digits.slice(2):digits,medicine,startDate,days,reminderDate,status:'pending',createdAt:new Date().toISOString()});if(!save())return;['refillCustomer','refillMobile','refillMedicine','refillDays'].forEach(id=>$(id).value='');$('refillStartDate').value=refillToday();updateRefillPreview();render();alert('Refill Reminder सेव्ह झाला. Reminder तारखेला App मध्ये WhatsApp बटण दिसेल.')};
const renderBeforeRefill=render;render=function(){renderBeforeRefill();renderRefillReminders()};renderRefillReminders();
