// Home: what the site is for, the main tools, what is new and when Project Azoth is back.
(function(){
"use strict";
var esc=App.esc;
var TILES=[["craft/calculator","craft","Crafting calculator","Everything an item needs, from raw materials to the last step."],["gather/map","gather","Map of Aeternum","Ores, plants, fishing, towns, expeditions and chests. Tick what you want to see."],
  ["craft/levelling","craft","Level a crafting skill","What to craft at each stage, the fast way or the cheap way."],["gather/gear","gear","Gathering gear by level","The tools, clothing and bags worth using as you level."],
  ["gather/runs","gather","Run planner","The fewest kinds of node that cover your craft list."],["gather/drops","gather","Where gear drops","Which creatures drop gathering gear, and where to farm them."],
  ["gear/tools","gear","Compare tools","Pickaxes, axes, sickles, knives and poles side by side."],["builds/noxie","builds","Builds and combat","Covered by Noxie’s Azoth Vault, our companion site."]];
App.page("home",{title:"Home",render:function(root){
  var log=App.LOG[0],news=log.n.concat(log.i||[]).slice(0,4);
  root.innerHTML='<div class="hero"><h1>Aeternum Crafting</h1><p>Crafting and gathering for New World: Aeternum, made for players of the Project Azoth fan server. Pick something to make and see what it takes from the very start.</p>'+
    '<div class="go"><a class="btn" href="#/craft/calculator">Start crafting</a><a class="btn ghost" href="#/gather/map">Open the map</a></div></div>'+
    '<div class="tiles">'+TILES.map(function(t){return '<a class="tile" style="--c:var(--c-'+t[1]+')" href="#/'+t[0]+'"><b>'+esc(t[2])+'</b><span>'+esc(t[3])+'</span></a>'}).join("")+'</div>'+
    '<div class="trio"><section class="card glass"><h2>Project Azoth</h2><div id="haz"><p class="muted">The fan-made server this site is for.</p></div><p><a href="#/azoth">Launch and progress</a> · <a href="'+App.DISCORD+'" target="_blank" rel="noopener">Project Azoth Discord</a></p></section>'+
    '<section class="card glass"><h2>New on the site</h2><ul>'+news.map(function(t){return '<li>'+esc(t.split(/[.:] /)[0])+'</li>'}).join("")+'</ul><p><a href="#/data/changelog">Full changelog</a></p></section>'+
    '<section class="card glass"><h2>Current season</h2><p>Season 10, Nighthaven: the final season of the official game, and the version this site is based on.</p><p><a href="#/season">What it changed for crafters and gatherers</a></p></section></div>';
  App.loadJSON("azoth.json").then(function(D){
    var c=D.countdowns[0],d=Math.ceil((new Date(c.at)-Date.now())/864e5);
    root.querySelector("#haz").innerHTML=d>0?'<p class="aclock"><span><b>'+d+'</b> '+(d===1?'day':'days')+'</span></p><p>until '+esc(c.title)+(c.unsure?App.unsure(c.unsure):'')+'</p>':'<p>'+esc(c.done)+'</p>';
  }).catch(function(){});
}});
})();
