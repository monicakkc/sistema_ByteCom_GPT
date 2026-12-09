const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let products=[];
let authMode='login';

async function api(url,options={}){
  const response=await fetch(url,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})}});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Não foi possível concluir a solicitação.');
  return data;
}
function setMode(mode){
  authMode=mode;
  const setup=mode==='setup';
  $('#authTitle').textContent=setup?'Crie o acesso da loja':'Acesso do administrador';
  $('#authDescription').textContent=setup?'Defina o usuário e a senha que serão usados para acessar o painel.':'Entre para gerenciar os produtos exibidos na vitrine da Byte & Com.';
  $('#authSubmit').innerHTML=setup?'Criar acesso <span>→</span>':'Entrar <span>→</span>';
  $('#authHelp').textContent=setup?'Use uma senha com pelo menos 8 caracteres. Guarde-a em um local seguro.':'Acesso exclusivo ao painel de produtos.';
  $('#confirmPasswordLabel').classList.toggle('hidden',!setup);
  $('#confirmPassword').required=setup;
  $('#adminPassword').autocomplete=setup?'new-password':'current-password';
  $('#authError').textContent='';
}
function showPanel(){ $('#authShell').classList.add('hidden');$('#adminPanel').classList.remove('hidden'); }
function showLogin(){ $('#authShell').classList.remove('hidden');$('#adminPanel').classList.add('hidden'); }
async function loadProducts(){products=await api('/api/products');renderAdminList();}
function renderAdminList(){
  $('#productCount').textContent=products.length;
  const list=$('#adminProductList');
  if(!products.length){list.innerHTML='<div class="admin-empty">Nenhum produto cadastrado. Use o formulário para adicionar o primeiro.</div>';return;}
  list.innerHTML=products.map(product=>`<div class="admin-item"><div class="admin-thumb">${product.image?`<img src="${product.image}" alt="">`:product.category==='Notebook'?'▱':'▣'}</div><div class="admin-item-info"><b>${esc(product.name)}</b><small>${esc(product.category)} · ${esc(product.condition)}${product.featured?' · Em destaque':''}${product.demo?' · Exemplo':''}</small></div><div class="admin-item-actions"><button type="button" data-edit="${esc(product.id)}">Editar</button><button type="button" class="delete-btn" data-delete="${esc(product.id)}">Remover</button></div></div>`).join('');
}
function resetProductForm(){ $('#productForm').reset();$('#productId').value='';$('#productFeatured').checked=true;$('#saveProduct').innerHTML='Adicionar à vitrine <span>→</span>';$('#cancelEdit').classList.add('hidden'); }
function startEdit(id){const product=products.find(item=>item.id===id);if(!product)return;$('#productId').value=product.id;$('#productName').value=product.name;$('#productCategory').value=product.category;$('#productCondition').value=product.condition;$('#productDescription').value=product.description||'';$('#productPrice').value=product.price||'';$('#productFeatured').checked=!!product.featured;$('#productImage').value='';$('#saveProduct').innerHTML='Salvar alterações <span>→</span>';$('#cancelEdit').classList.remove('hidden');$('#productForm').scrollIntoView({behavior:'smooth',block:'center'});}
function imageData(file){return new Promise((resolve,reject)=>{if(!file)return resolve('');const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Não foi possível ler a imagem.'));reader.readAsDataURL(file);});}

$('#year').textContent=new Date().getFullYear();
if(location.hostname.endsWith('github.io')){
  $('#authTitle').textContent='Painel administrativo';
  $('#authDescription').textContent='O acesso ao painel está disponível no servidor Node.js da loja.';
  $('#authForm').classList.add('hidden');
  $('#hostingNotice').classList.remove('hidden');
  $('#hostingNotice').textContent='O GitHub Pages publica somente a vitrine estática e não executa o serviço de login e cadastro. Para gerenciar produtos, execute o projeto com Node.js conforme as instruções do README.';
  $('#authHelp').textContent='O painel continua protegido por login quando acessado pelo servidor da loja.';
}else{
api('/api/auth/status').then(async status=>{
  if(status.authenticated){showPanel();await loadProducts();}
  else{showLogin();setMode(status.configured?'login':'setup');}
}).catch(()=>{showLogin();setMode('login');$('#authError').textContent='Não foi possível conectar ao servidor. Inicie o site pelo comando npm start.';});
}

$('#authForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const username=$('#adminUsername').value.trim();
  const password=$('#adminPassword').value;
  if(authMode==='setup'&&password!==$('#confirmPassword').value){$('#authError').textContent='As senhas não coincidem.';return;}
  const submit=$('#authSubmit');submit.disabled=true;$('#authError').textContent='';
  try{
    await api(authMode==='setup'?'/api/auth/setup':'/api/auth/login',{method:'POST',body:JSON.stringify({username,password})});
    showPanel();await loadProducts();
  }catch(error){$('#authError').textContent=error.message;}
  finally{submit.disabled=false;}
});
$('#logoutButton').addEventListener('click',async()=>{try{await api('/api/auth/logout',{method:'POST',body:'{}'});}finally{showLogin();$('#authForm').reset();setMode('login');}});
$('#productForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const id=$('#productId').value;
  const existing=products.find(product=>product.id===id);
  const file=$('#productImage').files[0];
  const product={name:$('#productName').value.trim(),category:$('#productCategory').value,condition:$('#productCondition').value,description:$('#productDescription').value.trim(),price:$('#productPrice').value.trim(),featured:$('#productFeatured').checked,demo:false,image:await imageData(file)||existing?.image||''};
  const save=$('#saveProduct');save.disabled=true;
  try{
    const saved=await api(id?`/api/products/${encodeURIComponent(id)}`:'/api/products',{method:id?'PUT':'POST',body:JSON.stringify(product)});
    if(id)products=products.map(item=>item.id===id?saved:item);else products.unshift(saved);
    renderAdminList();resetProductForm();
  }catch(error){window.alert(error.message);}
  finally{save.disabled=false;}
});
$('#cancelEdit').addEventListener('click',resetProductForm);
$('#adminProductList').addEventListener('click',async event=>{
  const edit=event.target.closest('[data-edit]');const remove=event.target.closest('[data-delete]');
  if(edit)startEdit(edit.dataset.edit);
  if(remove){
    const button=remove;button.disabled=true;
    try{await api(`/api/products/${encodeURIComponent(button.dataset.delete)}`,{method:'DELETE'});products=products.filter(product=>product.id!==button.dataset.delete);renderAdminList();if($('#productId').value===button.dataset.delete)resetProductForm();}
    catch(error){window.alert(error.message);button.disabled=false;}
  }
});
