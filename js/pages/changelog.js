// Info > Changelog. One release per day, newest first: {d: date, t: title, n: [new], i: [improved], f: [fixed]}.
// Keep lines short: what changed for the person using the site. A line ending "(by Name)" shows the name as a badge.
(function(){
"use strict";
var esc=App.esc;
App.LOG=[
  {d:"2026-12-16",t:"A new look, and a map of everything",
    n:["Home page: the main tools, what is new and the Project Azoth countdown in one place.","Map of Aeternum: every ore, tree, plant and animal, fishing hotspots, towns, shrines, expeditions, trials, crafting stations and chests, in lists you tick on and off.","Project Azoth: launch dates, progress and milestones.","Current season: what Season 10 changed for crafters and gatherers.","Service status: see whether the site, sign-in and Discord are up, without signing in."],
    i:["Calculator, gathering gear, levelling and tools are split into tabs, so you no longer scroll through one long page.","Calculator: the skill levels, fees and number of materials you need are in one strip at the top.","Gathering gear: each level stage is one row with its tool, clothing, bag and new nodes.","Run planner: every stop links to the map.","Where gear drops: clothing sets that drop from the same places share one card.","New colours: dark teal, parchment and gold over a moonlit castle.","The menu is across the top, with drop-down lists.","Much faster: no moving background or blur, and long lists only draw what is on screen.","This changelog is rewritten to be short and readable."],
    f:["The first visit after an update loads much faster: files now download together instead of one by one.","The run planner and item pages now use the same cheapest route as the calculator.","Fishing spots are no longer missing.","Noxie’s link points to the new address, azothvault.com."]},
  {d:"2026-12-05",t:"Phones, feedback and the fine print",
    n:["Request a change: send ideas, problems and data sources, and see what happens to them.","Roadmap and issues: what is planned, in progress and done.","Legal pages: terms, privacy and cookies, disclaimer and security."],
    i:["On phones, the menu slides out from a ☰ button.","Gathering gear explains why the Artisan’s tools beat the higher gear score Ethereal ones."]},
  {d:"2026-11-28",t:"Saved recipes and where to find things",
    n:["Saved recipes: press ☆ Save on any item. Sign in with Discord to keep them on every device.","Where gear drops: which creatures drop gathering gear, at what level and where.","Bags: the best satchel or duffel at each level, and the perks that lighten your load.","Where to get things: shops, salvage, quests, chests and creatures for materials no node drops.","Noxie’s build planner has its own page."],
    i:["The crafting plan reads top to bottom as numbered steps.","“Any” ingredients are drop-downs, and the cheapest choice is picked from your prices.","Attributes have sliders like in the game, with a running total of your bonuses.","Tool comparison has three slots, quick picks and a perk-by-perk grid.","Only Season 10 sources are used."],
    f:["Crafting XP now counts every ingredient, so levelling plans are right.","Obsidian Flux and Obsidian Sandpaper no longer need each other in a loop.","Wide tables fit the screen.","The + and − buttons on attributes are centred."]},
  {d:"2026-11-27",t:"From calculator to full site",
    n:["Level a crafting skill: what to craft at each stage, fastest or cheapest.","Run planner: the fewest kinds of node that cover your craft list.","Gathering gear by level, with best in slot for each skill.","Boosts: food, trophies, territory, music and attribute bonuses for every skill.","Item pages: recipe, where to get it and what it is used for.","Search from anywhere: press / and type."],
    i:["The calculator has a collapsible breakdown, skills and stations grouped, and crafting fees.","Anything not fully confirmed is marked “not 100%”.","Clearer item names."],
    f:["Levelling plans and settings stay saved after a reload."]},
  {d:"2026-11-26",t:"First version",n:["The first crafting calculator: raw materials, steps, requirements and optional prices."]}
];
var TAG={n:"New",i:"Improved",f:"Fixed"};
App.page("data/changelog",{title:"Changelog",render:function(root){
  var only="all";
  function li(k,t){var m=/^(.*?)\s*\(by ([^()]{1,40})\)$/.exec(t);return '<li><span class="ctag '+k+'">'+TAG[k]+'</span><span>'+esc(m?m[1]:t)+(m?' <span class="b plain by">'+esc(m[2])+'</span>':'')+'</span></li>'}
  function draw(){
    var h=App.LOG.map(function(r){
      var l=Object.keys(TAG).filter(function(k){return only==="all"||only===k}).map(function(k){return (r[k]||[]).map(function(t){return li(k,t)}).join("")}).join("");if(!l)return "";
      return '<article class="rel"><time datetime="'+r.d+'">'+new Date(r.d+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+'</time><div><h2>'+esc(r.t)+'</h2><ul>'+l+'</ul></div></article>';
    }).join("");
    root.innerHTML='<h1>Changelog</h1><p class="sub">What has changed on the site, newest first. Want something added? <a href="#/data/feedback">Request a change</a>.</p><nav class="seg" aria-label="Show">'+
      [["all","Everything"],["n","New"],["i","Improved"],["f","Fixed"]].map(function(t){return '<button type="button" data-only="'+t[0]+'"'+(t[0]===only?' aria-current="true"':'')+'>'+t[1]+'</button>'}).join("")+'</nav><section class="card">'+h+'</section>';
  }
  root.addEventListener("click",function(e){var b=e.target.closest("[data-only]");if(b){only=b.dataset.only;draw();root.querySelector('[data-only="'+only+'"]').focus()}});
  draw();
}});
})();
