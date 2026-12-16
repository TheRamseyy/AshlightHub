// Service status, public: is everything this site and Project Azoth rely on up right now? GitHub, Supabase and Discord
// publish their status; websites without one are checked by trying to reach them from your browser.
(function(){
"use strict";
var esc=App.esc;
var LIST=[
  {n:"This website",by:"Hosted by GitHub Pages",page:"https://www.githubstatus.com",part:"Pages"},
  {n:"Sign-in and saved recipes",by:"Run by Supabase",page:"https://status.supabase.com"},
  {n:"Discord",by:"Used to sign in, and home of the Project Azoth community",page:"https://discordstatus.com"},
  {n:"Project Azoth website",by:"projectazoth.com",ping:"https://projectazoth.com/"},
  {n:"Noxie’s Azoth Vault",by:"azothvault.com",ping:"https://azothvault.com/"}];
var KIND={operational:["ok","Working"],none:["ok","Working"],degraded_performance:["warn","Slow"],partial_outage:["warn","Partly down"],minor:["warn","Minor problems"],under_maintenance:["warn","Maintenance"],maintenance:["warn","Maintenance"],major_outage:["bad","Down"],major:["bad","Major problems"],critical:["bad","Down"]};
function check(s){
  if(s.ping)return fetch(s.ping,{mode:"no-cors",cache:"no-store"}).then(function(){return ["ok","Reachable"]},function(){return ["bad","Not reachable from here"]});
  return fetch(s.page+"/api/v2/summary.json").then(function(r){return r.json()}).then(function(d){
    var c=s.part&&(d.components||[]).filter(function(x){return x.name===s.part})[0],now=(d.incidents||[])[0];
    return (KIND[c?c.status:d.status.indicator]||["","Unknown"]).concat(now&&now.name||"");
  }).catch(function(){return ["","Could not check"]});
}
App.page("status",{title:"Service status",render:function(root){
  root.innerHTML='<h1>Service status</h1><p class="sub" id="sall" role="status">Checking…</p><section class="card glass" id="slist">'+LIST.map(function(s){return '<div class="svc"><i class="dot"></i><div><b>'+esc(s.n)+'</b><p>'+esc(s.by)+(s.page?' · <a href="'+s.page+'" target="_blank" rel="noopener">details</a>':'')+'</p></div><span class="state">…</span></div>'}).join("")+
    '</section><p><button type="button" class="sm" id="sre">Check again</button></p><section class="card glass"><h2>Project Azoth game servers</h2><p id="sgame">…</p><p><a href="'+App.DISCORD+'" target="_blank" rel="noopener">Project Azoth Discord</a> has the latest.</p></section><p class="note">Something on this site not working while everything here is fine? <a href="#/data/feedback">Report it</a>.</p>';
  function run(){
    root.querySelector("#sall").textContent="Checking…";
    Promise.all(LIST.map(function(s,i){return check(s).then(function(r){
      var e=root.querySelectorAll("#slist .svc")[i];e.querySelector(".dot").className="dot "+r[0];e.querySelector(".state").textContent=r[1]+(r[2]?": "+r[2]:"");return r[0];
    })})).then(function(a){
      var bad=a.filter(function(x){return x!=="ok"}).length;
      root.querySelector("#sall").textContent=(bad?bad+(bad===1?" service needs":" services need")+" a look.":"Everything is up.")+" Checked at "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+".";
    });
  }
  root.querySelector("#sre").addEventListener("click",run);run();
  App.loadJSON("azoth.json").then(function(D){root.querySelector("#sgame").textContent=D.servers+" (as of "+D.updated+")"}).catch(function(){root.querySelector("#sgame").textContent="No information right now."});
}});
})();
