(function(){
var ORD="SH-261224-0001";
var f=window.fetch;
window.fetch=function(u,o){u=String((u&&u.url)||u);
 if(u.indexOf('/api/orders/')>-1&&u.indexOf('/receipt')>-1)return Promise.resolve(new Response(JSON.stringify({ok:true}),{status:200,headers:{'content-type':'application/json'}}));
 if(u.indexOf('/api/orders')>-1)return Promise.resolve(new Response(JSON.stringify({ok:true,number:ORD,token:'',total:513}),{status:200,headers:{'content-type':'application/json'}}));
 if(u.indexOf('/api/')>-1)return Promise.resolve(new Response(JSON.stringify({ok:false}),{status:200,headers:{'content-type':'application/json'}}));
 return f.apply(window,arguments);};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.pkg');if(!b)return;
 var slug=location.pathname.replace(/\/$/,'').split('/').pop();var id=b.getAttribute('data-pkg');if(!slug||!id)return;
 e.preventDefault();e.stopPropagation();location.href='/pay/'+slug+'~pkg-'+encodeURIComponent(id)+'/';},true);
document.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();location.href='/order/'+ORD+'/';},true);
document.addEventListener('DOMContentLoaded',function(){
 var a=document.createElement('div');a.textContent='معاينة تصميم';
 a.style.cssText='position:fixed;z-index:9999;inset-inline-start:12px;bottom:88px;background:rgba(12,8,32,.86);color:#c9c2e8;border:1px solid rgba(255,255,255,.14);font:600 11px/1 system-ui,sans-serif;padding:7px 10px;border-radius:999px;pointer-events:none';
 document.body.appendChild(a);});
})();