// Project Azoth: when it launches, how far along it is and what it has reached. All facts are in data/azoth.json,
// each with its source; update that file (and its "updated" date) when there is news.
(function(){
"use strict";
var esc=App.esc;
// whole days for a date without a time; days and hours when there is a time
function left(at){
  var day=at.length===10,ms=new Date(day?at+"T23:59:59Z":at)-Date.now();if(ms<=0)return null;
  var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
  return day||d>2?[[d,d===1?"day":"days"]].concat(day?[]:[[h,h===1?"hour":"hours"]]):[[d*24+h,"hours"],[m,"minutes"]];
}
function when(at){return at.length===10?new Date(at+"T12:00:00Z").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"}):new Date(at).toLocaleString(undefined,{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})+" your time"}

App.page("azoth",{title:"Project Azoth",render:function(root){
  root.innerHTML='<h1>Project Azoth</h1><p class="loading">Loading…</p>';
  App.loadJSON("azoth.json").then(function(D){
    function src(k){var s=D.sources[k];return s?'<a class="asrc" href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>':''}
    root.innerHTML='<h1>Project Azoth</h1><p class="sub">The fan-made server this site is for: when it opens, how far along it is and what it has reached so far. Last checked '+esc(D.updated)+'.</p>'+
      '<div class="acount">'+D.countdowns.map(function(c,i){return '<section class="card glass"><h2>'+esc(c.title)+(c.unsure?App.unsure(c.unsure):'')+'</h2><p class="aclock" data-c="'+i+'"></p><p class="adate">'+esc(when(c.at))+'</p><p class="muted">'+esc(c.note)+'</p></section>'}).join("")+
      '<section class="card glass"><h2>'+esc(D.launch.title)+'</h2><p>'+esc(D.launch.text)+App.unsure(D.launch.unsure)+'</p><p><a class="btn" href="https://projectazoth.com/" target="_blank" rel="noopener">Project Azoth website ↗</a> <a class="btn ghost" href="'+App.DISCORD+'" target="_blank" rel="noopener">Join the Discord ↗</a></p></section></div>'+
      '<div class="acols"><section class="card" aria-labelledby="h-ms"><h2 id="h-ms">Milestones</h2><ol class="amiles">'+D.milestones.map(function(m){return '<li'+(m.next?' class="next"':'')+'><span class="awhen">'+esc(m.when)+'</span><b>'+esc(m.title)+'</b><p>'+esc(m.text)+'</p>'+src(m.src)+'</li>'}).join("")+'</ol></section>'+
      '<div><section class="card" aria-labelledby="h-pr"><h2 id="h-pr">Current progress</h2><p class="muted">The team rebuilds the server from recordings of the official one, and publishes how much of it they understand.</p>'+
        D.progress.map(function(p){return '<div class="aprog"><p><b>'+esc(p.name)+'</b><b>'+p.pct+'%</b></p><div class="abar" role="img" aria-label="'+esc(p.name)+': '+p.pct+'%"><i style="width:'+p.pct+'%"></i></div><p class="muted">'+esc(p.text)+'</p></div>'}).join("")+src("central")+
        '<h3>Already playable</h3><ul class="awork">'+D.working.map(function(w){return '<li>'+esc(w)+'</li>'}).join("")+'</ul>'+src("gt")+'</section>'+
      '<section class="card" aria-labelledby="h-pt"><h2 id="h-pt">'+esc(D.playtest.title)+'</h2><dl class="astats">'+D.playtest.stats.map(function(s){return '<div><dd>'+esc(s[0])+'</dd><dt>'+esc(s[1])+'</dt></div>'}).join("")+'</dl>'+src("vault")+'</section></div></div>'+
      '<p class="note">Project Azoth is an unofficial fan project, not affiliated with Amazon Games. Its terms say characters and progress can be wiped during tests. This page is written by this site, not by the Project Azoth team. Seen some news? <a href="#/data/feedback">Send it in</a>.</p>';
    function tick(){
      if(!root.isConnected&&ran){clearInterval(t);return}ran=true;
      root.querySelectorAll("[data-c]").forEach(function(e){var c=D.countdowns[+e.dataset.c],l=left(c.at);e.innerHTML=l?l.map(function(x){return '<span><b>'+x[0]+'</b> '+x[1]+'</span>'}).join(" "):'<span>'+esc(c.done)+'</span>'});
    }
    var ran=false,t=setInterval(tick,30000);tick();
  }).catch(function(e){root.innerHTML='<h1>Project Azoth</h1><p class="err">This page’s data did not load ('+esc(e.message)+'). Check your connection and reload the page.</p>'});
}});
})();
