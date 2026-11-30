"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const show=(id,on)=>{$(id).hidden=!on;};
 const message=text=>{$("message").textContent=text;};
 const label=p=>({free:"FREE",vip:"VIP",vip_plus:"VIP PLUS"})[p]||"Não informado";
 const money=(amount,currency)=>new Intl.NumberFormat("pt-BR",{style:"currency",currency}).format(amount/100);
 async function api(path,method="GET",data){
  const r=await fetch(path,{method,credentials:"same-origin",cache:"no-store",...(data?{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})});
  const result=await r.json();if(!r.ok)throw Error(result.error||"request_failed");return result;
 }
 function rows(id,items,format){const parent=$(id);parent.replaceChildren();if(!items.length){parent.textContent="Nenhum registro.";return;}for(const item of items){const p=document.createElement("p");p.textContent=format(item);parent.append(p);}}
 function clear(){show("auth",true);show("customer",false);show("admin",false);for(const id of ["identity","plan","customers","vip","plus","finance","payments"])$(id).textContent="";}
 async function finance(){const data=await api("/api/admin/finance");$("customers").textContent=data.customers;$("vip").textContent=data.active.find(x=>x.plan==="vip")?.total||0;$("plus").textContent=data.active.find(x=>x.plan==="vip_plus")?.total||0;rows("finance",data.amounts,x=>money(x.amountMinor,x.currency)+" · "+x.state+" · "+x.total+" registro(s)");}
 async function load(){clear();const me=await api("/api/me");$("identity").textContent=me.email;$("plan").textContent=label(me.plan);show("auth",false);show("customer",true);const data=await api("/api/me/payments");rows("payments",data.payments,x=>money(x.amountMinor,x.currency)+" · "+x.state);if(me.role==="admin"){await finance();show("admin",true);}}
 let busy=false;
 async function action(fn){if(busy)return;busy=true;try{await fn();}catch{message("Não foi possível concluir a operação. Verifique a conta de teste e tente novamente.");}finally{busy=false;}}
 $("account").addEventListener("submit",e=>{e.preventDefault();const mode=e.submitter?.value;const email=$("email").value.trim().toLowerCase();const password=$("password").value;$("password").value="";if(!email.endsWith(".invalid")){message("Use apenas um e-mail fictício terminado em .invalid.");return;}action(async()=>{if(mode==="register"){await api("/api/register","POST",{email,password});message("Conta FREE de teste criada. Entre para continuar.");}else{await api("/api/login","POST",{email,password});await load();message("Sessão de teste iniciada.");}});});
 $("logout").addEventListener("click",()=>action(async()=>{await api("/api/logout","POST",{});clear();message("Sessão encerrada.");}));
 $("refresh-admin").addEventListener("click",()=>action(finance));
 load().catch(()=>clear());
})();
