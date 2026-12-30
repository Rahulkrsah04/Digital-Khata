'use strict';
const $=s=>document.querySelector(s), content=$('#content'), dialog=$('#dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n/100);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const formatDate=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const sum=(arr,fn)=>arr.reduce((a,v)=>a+fn(v),0);
let state=null, view='dashboard', selected=null, query='', kind='all', range='all';
const views={dashboard:'Dashboard',customers:'Customers',transactions:'Transactions',expenses:'Expenses',invoices:'Invoices',reports:'Reports',settings:'Settings'};
const activeEntries=()=>state.entries.filter(x=>!x.voided), activeExpenses=()=>state.expenses.filter(x=>!x.voided);
const byId=id=>state.customers.find(x=>x.id===Number(id));
const button=(label,action,id='',tone='')=>'<button type="button" class="dk-btn '+tone+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
const field=(label,name,type='text',value='',attrs='')=>'<label class="dk-field">'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const textArea=(label,name,value='')=>'<label class="dk-field">'+esc(label)+'<textarea name="'+name+'" maxlength="500" rows="3">'+esc(value)+'</textarea></label>';
const panel=(title,subtitle,body,actions='')=>'<section class="transactions-section dk-panel"><div class="section-header"><div><h2 class="section-title">'+esc(title)+'</h2>'+(subtitle?'<p class="section-subtitle">'+esc(subtitle)+'</p>':'')+'</div><div class="dk-actions">'+actions+'</div></div>'+body+'</section>';
const table=(headers,rows,empty='No records yet.')=>'<div class="table-wrapper"><table class="transactions-table"><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''):'<tr><td class="dk-empty" colspan="'+headers.length+'">'+esc(empty)+'</td></tr>')+'</tbody></table></div>';
const badge=(text,cls)=>'<span class="status-badge '+cls+'">'+esc(text)+'</span>';
function message(text,bad=false){$('#status').textContent=text;$('#status').className=text?'dk-notice '+(bad?'bad':''):'';}
async function api(route,method='GET',body){
 const res=await fetch('/api/'+route,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const data=await res.json();if(res.status===401){location.replace('login.html');throw Error('Please sign in.');}if(!res.ok)throw Error(data.error||'Request failed.');return data;
}
async function refresh(){state=await api('state');$('#userName').textContent=state.user.name;$('#businessName').textContent=state.user.business;$('#initials').textContent=state.user.name.slice(0,2).toUpperCase();render();}
function navigate(target,id=null){selected=id;query='';kind='all';range='all';if(location.hash!=='#'+target){location.hash=target;}else{view=target;render();}closeSidebar();}
function closeSidebar(){$('#sidebar').classList.remove('active');$('#sidebarOverlay').classList.remove('active');}
$('#hamburger').onclick=()=>{$('#sidebar').classList.add('active');$('#sidebarOverlay').classList.add('active');};
$('#sidebarClose').onclick=$('#sidebarOverlay').onclick=closeSidebar;
function theme(dark){document.body.classList.toggle('dark',dark);$('#themeIcon').textContent=dark?'☀️':'🌙';localStorage.setItem('dk-theme',dark?'dark':'light');}
theme(localStorage.getItem('dk-theme')==='dark'||(!localStorage.getItem('dk-theme')&&matchMedia('(prefers-color-scheme: dark)').matches));
$('#darkModeToggle').onclick=()=>theme(!document.body.classList.contains('dark'));
$('#refresh').onclick=()=>refresh().then(()=>message('Records refreshed.')).catch(e=>message(e.message,true));
$('#logout').onclick=async()=>{try{await api('logout','POST',{});location.replace('login.html');}catch(e){message(e.message,true);}};
$('#closeDialog').onclick=()=>dialog.close();
window.addEventListener('hashchange',()=>{view=views[location.hash.slice(1)]?location.hash.slice(1):'dashboard';query='';kind='all';range='all';if(view!=='customers')selected=null;closeSidebar();if(state)render();});
document.querySelectorAll('.sidebar-nav a').forEach(a=>a.addEventListener('click',()=>{selected=null;query='';if(location.hash===a.getAttribute('href'))render();closeSidebar();}));
function cards(){
 const sale=sum(activeEntries(),e=>e.kind==='sale'?e.amount:0), received=sum(activeEntries(),e=>e.kind==='payment'?e.amount:0), expenses=sum(activeExpenses(),e=>e.amount), due=sum(state.customers,c=>Math.max(c.balance,0));
 const items=[['Sales recorded',money(sale),'💰','revenue'],['Payments received',money(received),'✅','profit'],['Outstanding dues',money(due),'👥','customers'],['Expenses',money(expenses),'💸','expenses']];
 return '<section class="analytics-cards">'+items.map(([label,value,icon,cls])=>'<div class="stat-card '+cls+'"><div class="card-header"><div class="card-icon '+cls+'-icon">'+icon+'</div></div><div class="card-body"><h3 class="card-label">'+label+'</h3><p class="card-value">'+value+'</p></div></div>').join('')+'</section>';
}
function transactionRows(entries){
 return entries.map(e=>[esc(e.customer),badge(e.kind==='sale'?'Sale / udhaar':'Payment received',e.kind==='sale'?'pending':'paid'),'<strong>'+money(e.amount)+'</strong>',formatDate(e.date),esc(e.note||'—'),e.voided?badge('Voided','failed'):button('Void','void-entry',e.id,'subtle')]);
}
function txnTable(entries){return table(['Customer','Type','Amount','Date','Note','Action'],transactionRows(entries),'Record a sale or payment to start your ledger.');}
function balances(list){return list.map(c=>[esc(c.name),esc(c.mobile||'—'),money(c.sales),money(c.payments),'<strong class="'+(c.balance>0?'dk-due':'dk-paid')+'">'+money(Math.abs(c.balance))+'</strong> '+(c.balance>0?'due':c.balance<0?'advance':'settled'),'<div class="dk-actions">'+button('Open ledger','ledger',c.id,'subtle')+(c.balance>0&&c.mobile?button('Remind','remind',c.id,'subtle'):'')+'</div>']);}
function customerTable(list){return table(['Customer','Mobile','Total sales','Received','Balance','Actions'],balances(list),'Add your first customer to start.');}
function chart(){
 const months=[];const now=new Date();for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({key:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),label:d.toLocaleString('en-IN',{month:'short'})});}
 for(const m of months){m.sales=sum(activeEntries(),e=>e.kind==='sale'&&e.date.startsWith(m.key)?e.amount:0);m.received=sum(activeEntries(),e=>e.kind==='payment'&&e.date.startsWith(m.key)?e.amount:0);m.expenses=sum(activeExpenses(),e=>e.date.startsWith(m.key)?e.amount:0);}
 const max=Math.max(1,...months.flatMap(m=>[m.sales,m.received,m.expenses]));
 return '<div class="dk-chart"><div class="dk-chart-legend"><span><i class="sales"></i>Sales</span><span><i class="payments"></i>Received</span><span><i class="expense"></i>Expenses</span></div><div class="dk-bars">'+months.map(m=>'<div class="dk-month"><div class="dk-bar-group">'+[['sales','Sales'],['received','Received'],['expenses','Expenses']].map(([key,label],i)=>'<span class="dk-bar b'+i+'" style="height:'+Math.max(m[key]?2:0,m[key]/max*100)+'%" title="'+label+': '+money(m[key])+'"></span>').join('')+'</div><span>'+m.label+'</span></div>').join('')+'</div><p class="dk-caption">Last six months · highest monthly value '+money(max===1?0:max)+'</p></div>';
}
function expensesBreakdown(){
 const cats=Object.create(null);for(const e of activeExpenses())cats[e.category]=(cats[e.category]||0)+e.amount;
 const total=sum(activeExpenses(),e=>e.amount);
 return '<div class="dk-breakdown">'+(total?Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([cat,n])=>'<div><div class="dk-between"><span>'+esc(cat)+'</span><strong>'+money(n)+'</strong></div><progress max="'+total+'" value="'+n+'"></progress></div>').join(''):'<p class="dk-empty">No expenses recorded.</p>')+'</div>';
}
function dashboard(){
 const outstanding=state.customers.filter(c=>c.balance>0).sort((a,b)=>b.balance-a.balance);
 return '<div class="dk-welcome"><div><h2>Welcome, '+esc(state.user.name.split(' ')[0])+'</h2><p>Here’s your business ledger overview.</p></div>'+button('Add customer','new-customer','','primary')+'</div>'+cards()+
 '<section class="quick-actions">'+[['Record sale','new-sale','primary','💳'],['Record payment','new-payment','success','💰'],['Add expense','new-expense','info','💸'],['Create invoice','new-invoice','warning','🧾']].map(([label,a,c,i])=>'<button class="action-btn '+c+'" data-action="'+a+'"><span class="action-icon">'+i+'</span><span class="action-text">'+label+'</span></button>').join('')+'</section>'+
 '<div class="dk-two">'+panel('Monthly activity','Sales, payments and expenses',chart())+panel('Expense categories','All recorded expenses',expensesBreakdown())+'</div>'+
 panel('Outstanding customer dues','Customers who owe you money',customerTable(outstanding.slice(0,5)),button('All customers','customers','','subtle'))+
 panel('Recent transactions','Latest valid ledger entries',txnTable(activeEntries().slice(0,5)),button('View all','transactions','','subtle'));
}
function searchInput(placeholder){return '<input class="dk-search" id="query" type="search" placeholder="'+esc(placeholder)+'" value="'+esc(query)+'" aria-label="'+esc(placeholder)+'">';}
function filterEntries(entries){const q=query.toLowerCase();return entries.filter(e=>(kind==='all'||e.kind===kind)&&(range==='all'||e.date.startsWith(today().slice(0,7)))&&[e.customer,e.note,e.date].some(x=>String(x).toLowerCase().includes(q)));}
const filterSelect=(id,opts,val)=>'<select id="'+id+'" class="dk-select" aria-label="'+(id==='kind'?'Transaction type':'Date range')+'">'+opts.map(([v,t])=>'<option value="'+v+'"'+(v===val?' selected':'')+'>'+t+'</option>').join('')+'</select>';
function customers(){
 const c=selected&&byId(selected);
 if(c){const entries=state.entries.filter(e=>e.customer_id===c.id);
 return '<div class="dk-welcome"><div>'+button('← Customers','customers','','subtle')+'<h2>'+esc(c.name)+'</h2><p>'+esc(c.mobile||'No mobile number')+' · '+esc(c.notes||'Customer ledger')+'</p></div>'+button('Edit customer','edit-customer',c.id,'subtle')+'</div>'+
  '<section class="dk-three">'+[['Sales',c.sales],['Payments',c.payments],[c.balance>=0?'Amount due':'Advance',Math.abs(c.balance)]].map(([l,n])=>'<div class="stat-card"><h3 class="card-label">'+l+'</h3><p class="card-value">'+money(n)+'</p></div>').join('')+'</section>'+
  panel('Ledger','Sales increase dues; received payments reduce them.',txnTable(entries),button('Record sale','customer-sale',c.id,'primary')+button('Record payment','customer-payment',c.id,'primary')+(c.mobile&&c.balance>0?button('WhatsApp reminder','remind',c.id,'subtle'):''));}
 const list=state.customers.filter(x=>[x.name,x.mobile,x.notes].some(v=>v.toLowerCase().includes(query.toLowerCase())));
 return panel('Your customers','Manage customer details and udhaar balances.',customerTable(list),searchInput('Search customers')+button('Add customer','new-customer','','primary'));
}
function transactions(){return panel('All transactions','Sales, payments and voided entries.',txnTable(filterEntries(state.entries)),searchInput('Search transactions')+filterSelect('kind',[['all','All types'],['sale','Sales'],['payment','Payments']],kind)+filterSelect('range',[['all','All dates'],['month','This month']],range)+button('New sale','new-sale','','primary')+button('New payment','new-payment','','subtle'));}
function expenses(){return panel('Business expenses','Record costs paid by your business.',table(['Category','Amount','Date','Note','Action'],state.expenses.filter(x=>[x.category,x.note,x.date].some(v=>v.toLowerCase().includes(query.toLowerCase()))).map(e=>[esc(e.category),money(e.amount),formatDate(e.date),esc(e.note||'—'),e.voided?badge('Voided','failed'):button('Void','void-expense',e.id,'subtle')]),'No expenses yet.'),searchInput('Search expenses')+button('Add expense','new-expense','','primary'));}
function invoices(){return panel('Sale invoices','Invoices create a sale in the customer ledger. Print or save as PDF. Not GST tax invoices.',table(['Invoice','Customer','Date','Amount','Status','Action'],state.entries.filter(e=>e.invoice).map(e=>['DK-'+e.id,esc(e.customer),formatDate(e.date),money(e.amount),e.voided?badge('Voided','failed'):badge('Issued','paid'),button('View / print','print-invoice',e.id,'subtle')]),'No invoices yet.'),button('Create invoice','new-invoice','','primary'));}
function reports(){
 const sales=sum(activeEntries(),e=>e.kind==='sale'?e.amount:0), received=sum(activeEntries(),e=>e.kind==='payment'?e.amount:0), expenses=sum(activeExpenses(),e=>e.amount);
 return cards()+panel('Cash summary','Recorded cash flow, not net accounting profit.',table(['Metric','Amount'],[['Payments received',money(received)],['Expenses paid',money(expenses)],['Recorded cash balance',money(received-expenses)],['Sales recorded',money(sales)]]),button('Export ledger CSV','csv-ledger','','primary')+button('Export expenses CSV','csv-expenses','','subtle')+button('Export customer CSV','csv-customers','','subtle'))+panel('Monthly activity','Past six months',chart());
}
function settings(){return panel('Business profile','Change your display details.', '<form class="dk-form" id="profileForm">'+field('Full name','name','text',state.user.name,'required maxlength="100"')+field('Business','business','text',state.user.business,'required maxlength="120"')+field('Email (sign-in)','email','email',state.user.email,'disabled')+field('Mobile','mobile','tel',state.user.mobile,'required maxlength="20"')+'<button class="dk-btn primary" type="submit">Save profile</button></form>')+panel('Security','Change your password. Other sessions will be signed out.', '<form class="dk-form" id="passwordForm">'+field('Current password','current','password','','required autocomplete="current-password" maxlength="128"')+field('New password','password','password','','required minlength="8" maxlength="128" autocomplete="new-password"')+field('Confirm password','confirm','password','','required minlength="8" maxlength="128" autocomplete="new-password"')+'<button class="dk-btn primary" type="submit">Change password</button></form>');}
function render(){if(!state)return;$('#pageTitle').textContent=views[view];document.querySelectorAll('.sidebar-nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+view));content.innerHTML=({dashboard,customers,transactions,expenses,invoices,reports,settings})[view]();
 const q=$('#query');if(q)q.addEventListener('input',()=>{const pos=q.selectionStart;query=q.value;render();const input=$('#query');input.focus();try{input.setSelectionRange(pos,pos);}catch{}});
 for(const key of ['kind','range']){const el=$('#'+key);if(el)el.onchange=()=>{if(key==='kind')kind=el.value;else range=el.value;render();};}
}
function modal(title,html){$('#dialogTitle').textContent=title;$('#dialogBody').innerHTML=html;dialog.showModal();}
function formModal(title,fields,action,method='POST',extra={}){
 modal(title,'<form id="modalForm" class="dk-form">'+fields+'<p id="formError" role="alert" class="dk-form-error"></p><div class="dk-actions"><button class="dk-btn primary" type="submit">Save</button>'+button('Cancel','close-modal','','subtle')+'</div></form>');
 $('#modalForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,btn=form.querySelector('[type=submit]');btn.disabled=true;try{const data={...Object.fromEntries(new FormData(form)),...extra};await api(action,method,data);dialog.close();await refresh();message('Saved successfully.');}catch(err){$('#formError').textContent=err.message;btn.disabled=false;}};
}
function customerModal(c){formModal(c?'Edit customer':'Add customer',field('Customer name','name','text',c?.name||'','required maxlength="120"')+field('Mobile (optional)','mobile','tel',c?.mobile||'','maxlength="20"')+textArea('Notes (optional)','notes',c?.notes||''),'customers',c?'PATCH':'POST',c?{id:c.id}:{});}
function entryModal(type,cid,invoice=false){
 if(!state.customers.length){customerModal();message('Add a customer before recording a sale or payment.');return;}
 const options=state.customers.map(c=>'<option value="'+c.id+'"'+(c.id===Number(cid)?' selected':'')+'>'+esc(c.name)+' · '+money(c.balance)+'</option>').join('');
 formModal(invoice?'Create sale invoice':type==='sale'?'Record sale / udhaar':'Record payment received','<label class="dk-field">Customer<select name="customer_id" required>'+options+'</select></label>'+field('Amount (₹)','amount','number','','required min="0.01" max="999999999.99" step="0.01"')+field('Date','date','date',today(),'required')+textArea(invoice?'Items / description':'Note (optional)','note')+'<p class="dk-caption">'+(type==='sale'?'This increases the customer’s outstanding balance.':'Record only money you have actually received. This does not transfer money.')+'</p>','entries','POST',{kind:type,invoice});
}
function expenseModal(){formModal('Add expense',field('Category','category','text','','required maxlength="80" list="categories"')+'<datalist id="categories"><option>Inventory</option><option>Rent</option><option>Transport</option><option>Utilities</option><option>Salaries</option><option>Other</option></datalist>'+field('Amount (₹)','amount','number','','required min="0.01" max="999999999.99" step="0.01"')+field('Date','date','date',today(),'required')+textArea('Note (optional)','note'),'expenses');}
function invoiceModal(id){const e=state.entries.find(x=>x.id===Number(id)&&x.invoice);if(!e)return;const c=byId(e.customer_id);modal('Invoice DK-'+e.id,'<article id="invoicePrint" class="dk-invoice"><h2>'+esc(state.user.business)+'</h2><p>'+esc(state.user.mobile)+'</p><h3>Sale invoice · DK-'+e.id+'</h3><p>Issued: '+formatDate(e.date)+'</p><p>Bill to: '+esc(c.name)+' '+esc(c.mobile)+'</p>'+(e.voided?'<strong>VOIDED</strong>':'')+table(['Description','Amount'],[[esc(e.note||'Goods / services'),money(e.amount)]])+'<h3>Total: '+money(e.amount)+'</h3><p>Simple sale invoice · Not a GST tax invoice</p></article><div class="dk-actions">'+button('Print / save PDF','print','','primary')+'</div>');}
function csv(name,headers,rows){
 const cell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s)&&typeof v!=='number')s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const blob=new Blob(['\uFEFF'+[headers,...rows].map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='digital-khata-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 try{
  if(views[a]){navigate(a);return;}
  if(a==='new-customer')customerModal();
  else if(a==='edit-customer')customerModal(byId(id));
  else if(a==='ledger'){selected=Number(id);navigate('customers',selected);}
  else if(a==='new-sale'||a==='customer-sale')entryModal('sale',id);
  else if(a==='new-payment'||a==='customer-payment')entryModal('payment',id);
  else if(a==='new-invoice')entryModal('sale',null,true);
  else if(a==='new-expense')expenseModal();
  else if(a==='close-modal')dialog.close();
  else if(a==='print-invoice')invoiceModal(id);
  else if(a==='print')window.print();
  else if(a==='remind'){const c=byId(id);if(!c?.mobile||c.balance<=0)return;const msg='Hello '+c.name+', this is a friendly reminder from '+state.user.business+'. Your outstanding balance is '+money(c.balance)+'. Please contact us to arrange payment. Thank you.'; const url='https://wa.me/91'+c.mobile+'?text='+encodeURIComponent(msg);modal('Payment reminder','<p>'+esc(msg)+'</p><p class="dk-caption">Review the message in WhatsApp before sending.</p><a class="dk-btn primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Open WhatsApp</a>');}
  else if(a==='void-entry'||a==='void-expense'){if(!confirm('Void this record? It remains in history but will be excluded from balances.'))return;await api(a==='void-entry'?'entries/void':'expenses/void','POST',{id:Number(id)});await refresh();message('Record voided.');}
  else if(a==='csv-ledger')csv('ledger',['Date','Customer','Type','Amount INR','Note','Invoice','Status'],state.entries.map(x=>[x.date,x.customer,x.kind,x.amount/100,x.note,x.invoice?'DK-'+x.id:'',x.voided?'Voided':'Active']));
  else if(a==='csv-expenses')csv('expenses',['Date','Category','Amount INR','Note','Status'],state.expenses.map(x=>[x.date,x.category,x.amount/100,x.note,x.voided?'Voided':'Active']));
  else if(a==='csv-customers')csv('customers',['Name','Mobile','Sales INR','Payments INR','Balance INR','Notes'],state.customers.map(x=>[x.name,x.mobile,x.sales/100,x.payments/100,x.balance/100,x.notes]));
 }catch(err){message(err.message,true);}
});
content.addEventListener('submit',async e=>{e.preventDefault();const f=e.target, data=Object.fromEntries(new FormData(f)),btn=f.querySelector('button[type=submit]');btn.disabled=true;try{if(f.id==='passwordForm'){if(data.password!==data.confirm)throw Error('Passwords do not match.');await api('password','POST',data);}else if(f.id==='profileForm')await api('profile','PATCH',data);await refresh();message('Settings saved.');}catch(err){message(err.message,true);btn.disabled=false;}});
view=views[location.hash.slice(1)]?location.hash.slice(1):'dashboard';
refresh().catch(e=>message(e.message,true));
