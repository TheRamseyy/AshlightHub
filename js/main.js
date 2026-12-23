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
var YT=/^[\w-]{11}$/,LIST=/^[\w-]{10,64}$/,player=null;
// hq for the big cover, the smaller 16:9 picture for the list
function thumb(id,small){return "https://i.ytimg.com/vi/"+id+(small?"/mqdefault.jpg":"/hqdefault.jpg")}
// the cover shown until play is pressed, so nothing loads from YouTube before that
function cover(v,label){return '<button type="button" class="vcover" data-play="'+esc(v.id)+'" aria-label="Play '+esc(label||v.t)+'"><img src="'+thumb(v.id)+'" alt="" width="480" height="360"><span class="vplay" aria-hidden="true"></span><span class="vt">'+esc(v.t)+'</span></button>'}
function play(id,list){
  if(!player)return;
  var src=list?"https://www.youtube-nocookie.com/embed/videoseries?list="+list+"&autoplay=1":"https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0";
  if(list?!LIST.test(list):!YT.test(id))return;
  player.innerHTML='<iframe src="'+src+'" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  document.querySelectorAll("[data-play],[data-list]").forEach(function(b){b.removeAttribute("aria-current")});
  document.querySelectorAll(list?'.vlist [data-list]':'.vlist [data-play="'+id+'"]').forEach(function(b){b.setAttribute("aria-current","true")});
  if(player.getBoundingClientRect().top<0||player.getBoundingClientRect().top>innerHeight-120)player.scrollIntoView({block:"center"});
}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-play],[data-list]");if(!b)return;
  e.preventDefault();play(b.dataset.play,b.dataset.list);
});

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
  function watch(v){return YT.test(v||"")?' <button type="button" class="watch" data-play="'+esc(v)+'">▶ Watch</button>':""}
  function posts(l){return l.map(function(p){return '<article class="post"><time datetime="'+esc(p.d)+'">'+day(p.d)+'</time><h3>'+esc(p.t)+unsure(p.unsure)+'</h3><p>'+esc(p.x)+src(p.src)+watch(p.v)+'</p></article>'}).join("")||'<p class="muted">Nothing yet.</p>'}
  // videos: the newest one waits behind its cover; the channel's upload list always has new videos, newest first
  var V=(D.videos||[]).filter(function(v){return YT.test(v.id)}),C=D.channel||{};
  player=$("player");
  player.innerHTML=V.length?cover(V[0]):'<p class="muted">No videos yet.</p>';
  $("vlist").innerHTML=V.map(function(v){return '<li><button type="button" class="vrow" data-play="'+esc(v.id)+'"><img src="'+thumb(v.id,1)+'" alt="" width="320" height="180" loading="lazy"><span><b>'+esc(v.t)+'</b><small>'+day(v.d)+'</small></span></button></li>'}).join("")+
    (LIST.test(C.uploads||"")?'<li><button type="button" class="vrow all" data-list="'+esc(C.uploads)+'"><span class="vall" aria-hidden="true">▶</span><span><b>All their videos</b><small>Newest first, including any posted after this page was updated</small></span></button></li>':"")+
    (C.url?'<li class="vch"><a href="'+safe(C.url)+'" target="_blank" rel="noopener">'+esc(C.name||"YouTube channel")+' ↗</a></li>':"");
  $("newsl").innerHTML=posts(D.news);
  $("devlog").innerHTML=posts(D.devlog);
  $("sources").innerHTML=Object.keys(S).map(function(k){return '<li><a href="'+safe(S[k][1])+'" target="_blank" rel="noopener">'+esc(S[k][0])+'</a></li>'}).join("");
  $("updated").textContent="Last checked "+day(D.updated)+".";
}
var VER=document.documentElement.dataset.v||"";
// keeps a copy of the page's files so the next visit opens at once (see sw.js)
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js?v="+VER).catch(function(){});
fetch("data/ashlight.json?v="+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(draw)
  .catch(function(){$("lead").innerHTML='<span class="err">The page did not load. Reload it to try again.</span>'});
})();
