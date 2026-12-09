const WHATSAPP = '5515996255515';
const services = [
  {icon:'⌘',title:'Manutenção de computadores',description:'Diagnóstico, manutenção preventiva e corretiva para computadores de mesa.',message:'Olá! Preciso de assistência para meu computador.'},
  {icon:'▱',title:'Manutenção de notebooks',description:'Suporte para notebooks, avaliação de falhas e orientação para reparos e upgrades.',message:'Olá! Preciso de assistência para meu notebook.'},
  {icon:'▤',title:'Impressoras e periféricos',description:'Ajuda técnica para impressoras e outros equipamentos periféricos.',message:'Olá! Preciso de assistência para uma impressora ou periférico.'},
  {icon:'↗',title:'Formatação e upgrade',description:'Formatação e melhorias de configuração para dar mais desempenho ao equipamento.',message:'Olá! Quero saber sobre formatação ou upgrade.'}
];
const $ = (selector, root=document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const wa = message => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
let products = [];
let carouselIndex = 0;

function money(value){if(!value)return '';const normalized=String(value).trim().replace(/\./g,'').replace(',','.');const number=Number(normalized);return Number.isFinite(number)?number.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):value;}
function productArt(product){
  if(product.image)return `<img class="uploaded-image" src="${product.image}" alt="${esc(product.name)}">`;
  const desktop=product.category==='Computador';
  return `<span class="art-glow"></span>${desktop?'<div class="mini-desktop"><div class="mini-monitor"><div class="mini-monitor-screen"></div></div><div class="mini-tower"></div></div>':'<div class="mini-laptop"><div class="mini-screen"></div><div class="mini-base"></div></div>'}`;
}
function renderProducts(){
  const carousel=$('#productCarousel');
  const featured=products.filter(product=>product.featured);
  if(!featured.length){carousel.innerHTML='<div class="empty-products">Nenhum produto em destaque no momento. Volte em breve ou fale com a loja pelo WhatsApp.</div>';carousel.style.transform='none';}
  else{
    carousel.innerHTML=featured.map(product=>`<article class="product-card"><button class="product-art product-image-trigger" type="button" data-product-id="${esc(product.id)}" aria-label="Ver detalhes de ${esc(product.name)}">${productArt(product)}<span class="product-badges"><span class="badge">${esc(product.category)}</span><span class="badge condition">${esc(product.condition)}</span>${product.demo?'<span class="badge demo-badge">Exemplo</span>':''}</span><span class="image-detail-hint">Ver detalhes <b>↗</b></span></button><div class="product-body"><span class="product-category">BYTE &amp; COM · ${esc(product.condition)}</span><h3>${esc(product.name)}</h3><p>${esc(product.description||'Consulte mais detalhes e disponibilidade com a nossa equipe.')}</p>${product.price?`<div class="product-price">${esc(money(product.price))}</div>`:'<div class="product-price"><span>Consulte disponibilidade</span></div>'}<div class="product-actions"><a class="product-cta" href="${wa(`Olá! Tenho interesse no produto: ${product.name}${product.condition?` (${product.condition})`:''}. Está disponível?`)}" target="_blank" rel="noreferrer">Tenho interesse <span>↗</span></a><button class="product-details-button" type="button" data-product-id="${esc(product.id)}">Detalhes</button></div></div></article>`).join('');
    updateCarousel();
  }
}
function updateCarousel(){const carousel=$('#productCarousel');if(!carousel||!carousel.children.length)return;const card=carousel.querySelector('.product-card');if(!card)return;const style=getComputedStyle(carousel);const gap=parseFloat(style.columnGap)||0;const max=Math.max(0,carousel.children.length-Math.max(1,Math.floor(carousel.parentElement.clientWidth/(card.getBoundingClientRect().width+gap))));carouselIndex=Math.min(carouselIndex,max);carousel.style.transform=`translateX(-${carouselIndex*(card.getBoundingClientRect().width+gap)}px)`;}
function renderServices(){$('#serviceGrid').innerHTML=services.map(service=>`<article class="service-card"><span class="service-icon">${service.icon}</span><h3>${service.title}</h3><p>${service.description}</p><a href="${wa(service.message)}" target="_blank" rel="noreferrer">Solicitar atendimento <span>↗</span></a></article>`).join('');}
renderServices();renderProducts();$('#year').textContent=new Date().getFullYear();
fetch('api/products').then(response=>{if(!response.ok)throw new Error('Servidor indisponível');return response.json();}).catch(()=>fetch('products.json').then(response=>{if(!response.ok)throw new Error('Vitrine indisponível');return response.json();})).then(items=>{products=items;renderProducts();}).catch(()=>{$('#productCarousel').innerHTML='<div class="empty-products">Não foi possível carregar a vitrine. Fale com a loja pelo WhatsApp para consultar os produtos.</div>';});
$('#productPrev').addEventListener('click',()=>{carouselIndex=Math.max(0,carouselIndex-1);updateCarousel();});
$('#productNext').addEventListener('click',()=>{carouselIndex+=1;updateCarousel();});
window.addEventListener('resize',updateCarousel);
const productDialog=$('#productDialog');
let lastProductTrigger=null;
function openProductDetails(productId,trigger){
  const product=products.find(item=>String(item.id)===String(productId));
  if(!product)return;
  lastProductTrigger=trigger;
  const message=`Olá! Tenho interesse no produto: ${product.name}${product.condition?` (${product.condition})`:''}. Está disponível?`;
  $('#productDialogContent').innerHTML=`<div class="product-dialog-art">${productArt(product)}</div><div class="product-dialog-copy"><span class="product-category">BYTE &amp; COM · ${esc(product.condition||'Disponível sob consulta')}</span><h2 id="productDialogTitle">${esc(product.name)}</h2><div class="product-dialog-tags"><span class="badge">${esc(product.category||'Informática')}</span><span class="badge condition">${esc(product.condition||'Consulte')}</span>${product.demo?'<span class="badge demo-badge">Exemplo</span>':''}</div><p>${esc(product.description||'Consulte as especificações completas e a disponibilidade com a nossa equipe.')}</p><dl class="product-specs"><div><dt>Categoria</dt><dd>${esc(product.category||'Não informada')}</dd></div><div><dt>Condição</dt><dd>${esc(product.condition||'Consulte a loja')}</dd></div><div><dt>Disponibilidade</dt><dd>Confirme com a loja pelo WhatsApp</dd></div></dl><div class="product-dialog-price">${product.price?esc(money(product.price)):'Consulte o valor'}</div><div class="product-actions"><a class="product-cta" href="${wa(message)}" target="_blank" rel="noreferrer">Tenho interesse <span>↗</span></a><button class="product-details-button" type="button" data-dialog-close>Fechar</button></div></div>`;
  productDialog.showModal();
  $('.product-dialog-close',productDialog).focus();
}
$('#productCarousel').addEventListener('click',event=>{
  const trigger=event.target.closest('[data-product-id]');
  if(trigger)openProductDetails(trigger.dataset.productId,trigger);
});
$('.product-dialog-close').addEventListener('click',()=>productDialog.close());
productDialog.addEventListener('click',event=>{if(event.target===productDialog||event.target.closest('[data-dialog-close]'))productDialog.close();});
productDialog.addEventListener('close',()=>lastProductTrigger?.focus());
const menu=$('.menu-toggle');menu.addEventListener('click',()=>{const open=$('.main-nav').classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'×':'☰';});
$('.main-nav').addEventListener('click',event=>{if(event.target.closest('a')){$('.main-nav').classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';}});
document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.nav-link').forEach(item=>item.classList.remove('active'));link.classList.add('active');}));
