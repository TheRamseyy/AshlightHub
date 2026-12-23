// Ashlight Watch: draws the one page from data/ashlight.json. All text from the file is escaped before it goes on the page.
(function(){
"use strict";
// the old crafting site kept a craft list, prices and a sign-in here; none of it is used any more
try{["nwcalc.v2","nwapp.session","nwapp.lastRoute"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function safe(u){return /^https:\/\//.test(u||"")?esc(u):"#"}
function day(d){var t=new Date(d+"T12:00:00Z");return isNaN(t)?esc(d):t.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}
function unsure(tip){return tip?' <span class="unsure" tabindex="0" title="'+esc(tip)+'" aria-label="Not confirmed: '+esc(tip)+'">not confirmed</span>':""}
function $(id){return document.getElementById(id)}

function draw(D){
  var S=D.sources||{};
  function src(k){var s=S[k];return s?' <a class="src" href="'+safe(s[1])+'" target="_blank" rel="noopener">Source</a>':""}
  var A=D.about;
  $("lead").innerHTML=esc(A.lead);
  $("status").textContent=A.status;
  $("facts").innerHTML=A.facts.map(function(f){return '<div><dt>'+esc(f[0])+'</dt><dd>'+esc(f[1])+'</dd></div>'}).join("")+'<p class="from">'+src(A.src)+'</p>';
  $("links").innerHTML=(D.links||[]).map(function(l){return '<a class="btn" href="'+safe(l[1])+'" target="_blank" rel="noopener">'+esc(l[0])+' ↗</a>'}).join("");
  var LBL={done:"Done",now:"Now",next:"Next"};
  $("road").innerHTML=D.roadmap.map(function(r){return '<li class="rm '+esc(r.s)+'"><span class="dot" aria-hidden="true"></span><div><span class="when"><b>'+esc(LBL[r.s]||r.s)+'</b> · '+esc(r.d)+'</span><h3>'+esc(r.t)+unsure(r.unsure)+'</h3><p>'+esc(r.x)+src(r.src)+'</p></div></li>'}).join("");
  function posts(l){return l.map(function(p){return '<article class="post"><time datetime="'+esc(p.d)+'">'+day(p.d)+'</time><h3>'+esc(p.t)+unsure(p.unsure)+'</h3><p>'+esc(p.x)+src(p.src)+'</p></article>'}).join("")||'<p class="muted">Nothing yet.</p>'}
  $("newsl").innerHTML=posts(D.news);
  $("devlog").innerHTML=posts(D.devlog);
  $("sources").innerHTML=Object.keys(S).map(function(k){return '<li><a href="'+safe(S[k][1])+'" target="_blank" rel="noopener">'+esc(S[k][0])+'</a></li>'}).join("");
  $("updated").textContent="Last checked "+day(D.updated)+".";
}
fetch("data/ashlight.json?v="+(document.documentElement.dataset.v||"")).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(draw)
  .catch(function(){$("lead").innerHTML='<span class="err">The page did not load. Reload it to try again.</span>'});
})();
