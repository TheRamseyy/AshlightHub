// Current season: what Season 10 changed, for crafters and gatherers. Facts from the official Season 10 patch notes as
// kept on nwdb; combat and builds are left to Noxie's Azoth Vault.
(function(){
"use strict";
var NOTES="https://nwdb.info/patch-notes/live/season-10-nighthaven";
var CRAFT=[["Perk charms","Gear can have up to four sockets, each for a type of charm: gem, defensive, offensive or skill. Some charms drop finished, but most are crafted from rare endgame materials."],
  ["No more attribute perks","Gear no longer adds attribute points; you get them from levelling instead. Timeless shards and the recipes that chose attributes are gone."],
  ["Gear score up to 800","The cap rises from 725 to 800. Gathering tools still stop at 725 (Ethereal), and fishing poles at 700."],
  ["Umbrals are a currency","Any gear from gear score 700 can be upgraded with umbrals, held in a wallet with a weekly limit. The old 725 artifact upgrade recipes are removed."],
  ["Gathering itself is unchanged","The patch notes list no changes to nodes, respawn times, gathering tools or trade skill levels."]];
var WORLD=[["Nighthaven","A new zone in the west with its own story, for level 65 and up."],["Level cap 70","Raised from 65."],["Catacombs","A timed, ever-changing dungeon for up to three players."],["Isle of Night","A raid for ten players."],["The Tower of Calomel","A new Outpost Rush map, 20 against 20."]];
App.page("season",{title:"Current season",render:function(root){
  function cards(l){return '<div class="sfacts">'+l.map(function(x){return '<div class="card glass"><h3>'+App.esc(x[0])+'</h3><p>'+App.esc(x[1])+'</p></div>'}).join("")+'</div>'}
  root.innerHTML='<h1>Season 10: Nighthaven</h1><p class="sub">Released on 13 October 2025, this is the final season of the official game, which closes on 31 January 2027. Everything on this site comes from its game files.</p>'+
    '<section class="card"><h2>For crafters and gatherers</h2>'+cards(CRAFT)+'</section><section class="card"><h2>New in the world</h2>'+cards(WORLD)+'<p><a href="#/gather/map">See Nighthaven on the map</a></p></section>'+
    '<section class="card"><h2>On Project Azoth</h2><p>Project Azoth rebuilds this season’s game and makes some changes of its own, such as its version of daggers and its PvP balance. Ask on the <a href="'+App.DISCORD+'" target="_blank" rel="noopener">Project Azoth Discord</a> if something plays differently.</p>'+
    '<p>For set bonuses, artifacts, builds and combat this season, see <a href="https://azothvault.com/" target="_blank" rel="noopener">Noxie’s Azoth Vault</a>. Source: <a href="'+NOTES+'" target="_blank" rel="noopener">Season 10 patch notes on nwdb</a>.</p></section>';
}});
})();
