"use strict";
(() => {
const $=id=>document.getElementById(id);
const plans=["free","vip","vip_plus"];
function update(){const currency=document.querySelector('[name="currency"]:checked').value;const period=document.querySelector('[name="period"]:checked').value;const fmt=new Intl.NumberFormat(currency==="BRL"?"pt-BR":"en-US",{style:"currency",currency});for(const [i,plan] of plans.entries()){const q=PhantonCatalog.quote(plan,currency,period);$("price-"+i).textContent=q.amountMinor?fmt.format(q.amountMinor/100):"Grátis";$("period-"+i).textContent=q.amountMinor?(period==="year"?"por ano (total)":"por mês"):"Sem mensalidade";}const q=PhantonCatalog.quote($("preview-plan").value,currency,period);$("quote-plan").textContent=q.name;$("quote-currency").textContent=currency;$("quote-period").textContent=q.amountMinor?(period==="year"?"Anual":"Mensal"):"Sem mensalidade";$("quote-total").textContent=fmt.format(q.amountMinor/100);}
document.querySelectorAll(".controls input").forEach(el=>el.addEventListener("change",update));$("preview-plan").addEventListener("change",update);update();
})();
