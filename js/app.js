// The menu (a bar under the header; a slide-out on phones) and start-up. To add a page: create js/pages/<name>.js, add a <script> line in index.html,
// and set its menu entry below . See docs/adding-a-page.md.
(function(){
"use strict";
App.menu=[
  {label:"Home",key:"azoth",items:[{route:"home",label:"Home"}]},
  {label:"Craft",items:[{route:"craft/calculator",label:"Calculator"},{route:"craft/saved",label:"Saved recipes"},{route:"craft/levelling",label:"Level a crafting skill"}]},
  {label:"Gather",items:[{route:"gather/gear",label:"Gathering gear by level"},{route:"gather/runs",label:"Run planner"},{route:"gather/drops",label:"Where gear drops"}]},
  {label:"Map",key:"gather",items:[{route:"gather/map",label:"Map"}]},
  {label:"Gear",items:[{route:"gear/tools",label:"Tools"},{route:"gear/attributes",label:"Attributes"},{route:"gear/perks",label:"Tool perks"}]},
  {label:"Builds",items:[{route:"builds/noxie",label:"Builds"}]},
  {label:"Project Azoth",key:"azoth",items:[{route:"azoth",label:"Launch and progress"},{route:"season",label:"Current season"},{href:App.DISCORD,label:"Project Azoth Discord \u2197"}]},
  {label:"Info",key:"data",items:[{route:"status",label:"Service status"},{route:"data/roadmap",label:"Roadmap and issues"},{route:"data/feedback",label:"Request a change"},{route:"data/changelog",label:"Changelog"},{route:"data/about",label:"About the data"},{route:"data/limits",label:"Known limits"},{route:"legal",label:"Legal and privacy"}]},
  {label:"Admin",items:[{route:"admin",label:"Admin",admin:1}]}
];

// Header search: any craftable item or material, opens its item page
var gi=document.getElementById("gq"),gb=document.getElementById("gsugg");
App.attachSearch(gi,gb,function(id){gi.value="";gi.blur();App.go("item/"+encodeURIComponent(id))});
gi.addEventListener("focus",function(){App.loadData().catch(function(){})},{once:true});
document.addEventListener("keydown",function(e){
  var t=e.target.tagName;
  if(e.key==="/"&&t!=="INPUT"&&t!=="TEXTAREA"&&t!=="SELECT"){e.preventDefault();gi.focus()}
});

// Phones: the menu button slides the menu out; it closes on a link, outside tap, Escape or page change
var mb=document.getElementById("menubtn"),side=document.getElementById("side"),scrim=document.getElementById("scrim");
function menu(open){
  document.body.classList.toggle("menu-open",open);scrim.hidden=!open;
  mb.setAttribute("aria-expanded",open);mb.setAttribute("aria-label",open?"Close menu":"Open menu");
  if(open){var f=side.querySelector("[aria-current]")||side.querySelector("a");if(f)f.focus({preventScroll:true})}
}
mb.addEventListener("click",function(){menu(!document.body.classList.contains("menu-open"))});
scrim.addEventListener("click",function(){menu(false)});
side.addEventListener("click",function(e){if(e.target.closest("a"))menu(false)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&document.body.classList.contains("menu-open")){menu(false);mb.focus()}});
window.addEventListener("hashchange",function(){menu(false)});

// Computers: each group opens its list on hover, click or keyboard; only one is open at a time
function groups(keep){side.querySelectorAll(".mg.open").forEach(function(g){if(g!==keep){g.classList.remove("open");g.querySelector(".gh").setAttribute("aria-expanded","false")}})}
document.addEventListener("click",function(e){
  var b=e.target.closest("button.gh"),g=b&&b.parentNode;groups(g);
  if(g)b.setAttribute("aria-expanded",g.classList.toggle("open"));
});
side.addEventListener("keydown",function(e){var g=e.target.closest(".mg.open");if(e.key==="Escape"&&g){groups();g.querySelector(".gh").focus()}});

// "Skip to content" must not change the page link
document.querySelector(".skip").addEventListener("click",function(e){e.preventDefault();document.getElementById("main").focus()});

App.start();
})();
