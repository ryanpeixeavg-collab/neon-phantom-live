"use strict";
const PhantonCatalog=(()=>{const catalog={"free":{"name":"FREE","BRL":{"month":0,"year":0},"USD":{"month":0,"year":0}},"vip":{"name":"VIP","BRL":{"month":4990,"year":49990},"USD":{"month":999,"year":9990}},"vip_plus":{"name":"VIP PLUS","BRL":{"month":8990,"year":89990},"USD":{"month":1799,"year":17990}}};
function quote(plan,currency,period){if(!["free","vip","vip_plus"].includes(plan)||!["BRL","USD"].includes(currency)||!["month","year"].includes(period))throw new RangeError("Invalid plan, currency or period");return {plan,name:catalog[plan].name,currency,period,amountMinor:catalog[plan][currency][period],active:false};}
return Object.freeze({quote});})();
