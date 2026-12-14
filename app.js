(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const catalog = new Map(window.DECOTIK_CATALOG.map(p => [p.id, p]));
  const key = 'decotik.quote.v1';
  const format = new Intl.NumberFormat('fa-IR', {maximumFractionDigits: 2});
  const fa = n => format.format(n);
  const normalize = s => String(s).normalize('NFKC').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  const safeQty = q => Number.isInteger(q) && q >= 1 && q <= 100000;
  let cart = new Map();
  try { const raw=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(raw)) for(const item of raw) if(Array.isArray(item)&&catalog.has(item[0])&&safeQty(item[1])) cart.set(item[0],item[1]); } catch {}
  let noticeTimer;
  function notify(message) { $('notice').textContent=message; clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>{$('notice').textContent='';},3500); }
  function save() { try { localStorage.setItem(key,JSON.stringify([...cart])); } catch { notify('ذخیره دائمی مرورگر در دسترس نیست؛ سبد فقط در این نشست حفظ می‌شود.'); } }
  function element(tag,text,cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; }
  function invalidateQuote(){ $('quote-output').hidden=true; $('send-quote').removeAttribute('href'); $('quote-text').value=''; }
  function renderCart(){
    const host=$('cart-items'); host.replaceChildren(); $('cart-count').textContent=fa([...cart.values()].reduce((a,b)=>a+b,0));
    $('clear-cart').disabled=!cart.size;
    if(!cart.size){host.append(element('p','سبد استعلام خالی است.')); const link=element('a','انتخاب محصولات');link.href='#shop';host.append(link);return;}
    for(const [id,qty] of cart){const p=catalog.get(id);const row=element('div',undefined,'cart-row');const desc=element('div');desc.append(element('strong',p.name),element('p',`واحد: ${p.unit} | قیمت: استعلام`,'muted'));const label=element('label','تعداد');const input=element('input');input.type='number';input.min='1';input.max='100000';input.step='1';input.value=qty;input.setAttribute('aria-label',`تعداد ${p.name}`);input.dataset.qty=id;label.append(input);const remove=element('button','حذف','secondary');remove.type='button';remove.dataset.remove=id;remove.setAttribute('aria-label',`حذف ${p.name}`);row.append(desc,label,remove);host.append(row);}
  }
  function changed(){save();renderCart();invalidateQuote();}
  const sections=[...document.querySelectorAll('[data-page]')];
  function route(){const hash=location.hash.slice(1);const page=sections.some(s=>s.id===hash)?hash:'home';for(const s of sections)s.hidden=s.id!==page;for(const a of document.querySelectorAll('[data-nav]')){if(a.dataset.nav===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}const active=$(page); document.title=`${active.querySelector('h1').textContent} | دکو تیک`; if(hash!=='main')window.scrollTo(0,0);}
  function filter(){const query=normalize($('search').value).split(' ').filter(Boolean),cat=$('category').value;let shown=0;for(const card of document.querySelectorAll('[data-product]')){const p=catalog.get(card.dataset.product);const text=normalize([p.name,window.DECOTIK_CATEGORIES[p.category],...Object.values(p.specs)].join(' '));const visible=(cat==='all'||cat===p.category)&&query.every(t=>text.includes(t));card.hidden=!visible;if(visible)shown++;}$('result-count').textContent=`${fa(shown)} محصول`; $('no-results').hidden=shown!==0;}
  document.addEventListener('click',event=>{const target=event.target.closest('button,a');if(!target)return;
    if(target.dataset.add){const id=target.dataset.add;if(!catalog.has(id))return;const qty=(cart.get(id)||0)+1;if(!safeQty(qty)){notify('حداکثر تعداد این محصول ثبت شده است.');return;}cart.set(id,qty);changed();notify('محصول به سبد استعلام اضافه شد.');}
    if(target.dataset.remove){cart.delete(target.dataset.remove);changed();}
    if(target.dataset.categoryLink){$('category').value=target.dataset.categoryLink;$('search').value='';filter();}
  });
  $('cart-items').addEventListener('change',event=>{const input=event.target;if(!input.dataset.qty)return;const qty=input.valueAsNumber;if(!safeQty(qty)){input.value=cart.get(input.dataset.qty);notify('تعداد باید عدد صحیح بین ۱ تا ۱۰۰٬۰۰۰ باشد.');return;}cart.set(input.dataset.qty,qty);changed();});
  $('clear-cart').addEventListener('click',()=>{cart.clear();changed();});
  $('search').addEventListener('input',filter);$('category').addEventListener('change',filter);$('reset-filters').addEventListener('click',()=>{$('search').value='';$('category').value='all';filter();});
  $('quote-form').addEventListener('input',invalidateQuote);
  $('quote-form').addEventListener('submit',event=>{event.preventDefault();const f=new FormData(event.currentTarget);if(!cart.size&&!String(f.get('notes')).trim()){notify('یک محصول انتخاب کنید یا درخواست خود را در توضیحات بنویسید.');return;}
    const lines=['سلام، درخواست استعلام قیمت از دکو تیک دارم.','',...([...cart].map(([id,q],i)=>{const p=catalog.get(id);return `${fa(i+1)}. ${p.name} — ${fa(q)} ${p.unit}`;}))];for(const [field,label] of [['name','نام'],['phone','تماس'],['location','محل پروژه'],['notes','توضیحات']]){const value=String(f.get(field)||'').trim();if(value)lines.push(`${label}: ${value}`);}lines.push('لطفاً قیمت، موجودی و شرایط ارسال را اعلام کنید.');const text=lines.join('\n');$('quote-text').value=text;$('send-quote').href='https://wa.me/989377334650?text='+encodeURIComponent(text);$('quote-output').hidden=false;});
  $('copy-quote').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('quote-text').value);notify('متن کپی شد.');}catch{$('quote-text').focus();$('quote-text').select();notify('متن انتخاب شد؛ با گزینه Copy آن را کپی کنید.');}});
  $('calc-form').addEventListener('input',()=>{$('calc-result').textContent='';});
  $('calc-form').addEventListener('submit',event=>{event.preventDefault();const f=new FormData(event.currentTarget);const [strips,height,width,roll,extra]=['strips','height','width','roll','extra'].map(k=>Number(f.get(k)));if(![strips,height,width,roll,extra].every(Number.isFinite)||!Number.isInteger(strips)||strips<1||height<=0||width<=0||roll<=0||extra<0)return;const length=strips*height*(1+extra/100);const area=length*width/100;const rolls=Math.ceil(length/roll);$('calc-result').textContent=`طول کل توری: ${fa(length)} متر\nسطح توری: ${fa(area)} متر مربع\nحداقل نظری تعداد رول: ${fa(rolls)} رول`;});
  window.addEventListener('hashchange',route);filter();renderCart();route();
})();
document.getElementById('global-search').addEventListener('submit',e=>{e.preventDefault();document.getElementById('category').value='all';const input=document.getElementById('search');input.value=e.currentTarget.querySelector('input').value;input.dispatchEvent(new Event('input'));location.hash='shop';});
