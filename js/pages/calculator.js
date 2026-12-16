// Craft > Calculator: what you need from the very start to craft your list.
// Craft list and swaps on top, a summary strip, then one tab per question (plan, shopping list, costs, skills, tree).
(function(){
"use strict";
var esc=App.esc,fmt=App.fmt,nm=App.nm,S=App.state;
var openTree={};// tree path -> open (true/false), only for nodes the user toggled
var TABS=[["plan","Crafting plan"],["shop","Shopping list"],["cost","Costs"],["skills","Skills and stations"],["tree","Breakdown"]];
var TRY=["Artisan_LongswordT52","IngotT3","2hPickT5","BagAT5"];
var GATHER=["Mining","Logging","Harvesting","Skinning","Fishing"];

function html(){
  var tabs=App.tabs("calc",TABS);// first, so the panes know which one is open
  return '<h1>What are you crafting?</h1><p class="sub" id="stat"></p>'+
  '<div class="ctop">'+
    '<section class="card glass" aria-labelledby="h-list"><h2 id="h-list">Craft list</h2>'+
      '<div class="row"><input id="target" class="grow" placeholder="Search an item to add, e.g. Steel Ingot" autocomplete="off" aria-label="Search a craftable item">'+
      '<input id="qty" class="q" type="number" min="1" value="1" inputmode="numeric" aria-label="Quantity"></div>'+
      '<div id="sugg" class="sugg" hidden></div><div id="list"></div></section>'+
    '<section class="card glass" id="flexcard" aria-labelledby="h-flex" hidden><h2 id="h-flex">Materials you can swap</h2>'+
      '<p class="muted" style="margin:0 0 6px">These recipes take any item of a type. The cheapest by your prices is used, or the standard one.</p><div id="flex"></div></section>'+
  '</div>'+
  '<div id="out" hidden><section class="card glass need" id="need" aria-label="Summary"></section>'+tabs+
    '<section class="card"'+App.pane("calc","plan")+' aria-label="Crafting plan"><p class="muted lead">Do it top to bottom: gather and buy, then each step in order. Hover or tab to anything a card needs to see where it comes from.</p><div id="flow"></div></section>'+
    '<section class="card"'+App.pane("calc","shop")+' aria-labelledby="h-raw"><h2 id="h-raw">Gather or buy <span class="act"><button class="sm" id="copyraw" type="button">Copy shopping list</button></span></h2><div id="raw"></div></section>'+
    '<div'+App.pane("calc","cost")+'><div class="cols2">'+
      '<section class="card" aria-labelledby="h-price"><h2 id="h-price">Material prices</h2><p class="muted lead">Optional. Type what each one costs on your market and the totals fill in.</p><div id="prices"></div></section>'+
      '<section class="card" aria-labelledby="h-steps"><h2 id="h-steps">Craft it or buy it?</h2><p class="muted lead">Enter the market price of something you would craft to see which is cheaper. The cheaper way is used in the plan.</p><div id="steps"></div></section></div></div>'+
    '<div'+App.pane("calc","skills")+'><div class="cols2">'+
      '<section class="card" aria-labelledby="h-skills"><h2 id="h-skills">Crafting skills needed</h2><div id="skills"></div></section>'+
      '<section class="card" aria-labelledby="h-st"><h2 id="h-st">Stations to visit</h2><div id="stations"></div></section></div></div>'+
    '<section class="card"'+App.pane("calc","tree")+' aria-labelledby="h-tree"><h2 id="h-tree">Breakdown tree <span class="act"><button class="sm" id="expall" type="button">Expand all</button><button class="sm" id="colall" type="button">Collapse all</button></span></h2>'+
      '<div class="legend"><span class="b craft">crafted</span><span class="b raw">gather / raw</span><span class="b buy">bought</span><span class="b cat">swappable "any" item</span></div><div id="tree"></div></section>'+
  '</div>';
}

App.page("craft/calculator",{title:"Crafting calculator",needsData:true,render:function(root){
  root.innerHTML=html();
  var $=function(id){return root.querySelector("#"+id)};
  var D=App.data,byOut=D.byOut;
  S.list=S.list.filter(function(e){return byOut[e.id]||D.N[e.id]});
  $("stat").textContent=fmt(D.craftCount)+" craftable items from "+fmt(D.R.length)+" recipes, read from the game files and not yet checked on Azoth.";
  var flow=App.Flow($("flow"));

  var route={pick:{},buy:{},auto:{buy:[],pick:[],reagent:[]}},sources=null;
  // the cheapest route: "any X" choices and buy-instead-of-craft, from your prices and choices
  function calc(){
    route=App.bestRoute(S.list);
    return NWCalc.expand(S.list,{byOut:byOut,cats:D.C,buy:route.buy,pick:route.pick});
  }
  function costOpt(){return {byOut:byOut,cats:D.C,prices:S.prices,buy:route.buy,pick:route.pick}}
  function stLabel(s){return NWCalc.stationLabel(s)}
  function has(id){var p=S.prices[id];return p!=null&&p!==""}
  function round(n){return fmt(Math.round(n*100)/100)}
  function byName(a,b){return nm(a).localeCompare(nm(b))}
  function fees(c){return c.order.reduce(function(s,id){return s+(c.crafts[id].r.fee||0)*c.crafts[id].times},0)}
  function priced(c){var t=0,n=0,ids=Object.keys(c.raw);ids.forEach(function(id){if(has(id)){t+=S.prices[id]*c.raw[id];n++}});return {t:t,n:n,of:ids.length}}
  // raw materials grouped by where they come from; gathered ones use the easiest node for each
  function groups(c){
    var g={};
    Object.keys(c.raw).forEach(function(id){
      var nl=byOut[id]?[]:App.nodesFor(id),k=byOut[id]?"Buy":nl.length?nl[0].v[1]:"Other sources";
      var e=g[k]=g[k]||{k:k,lv:0,l:[]};e.l.push({id:id,nodes:nl});if(nl.length)e.lv=Math.max(e.lv,nl[0].v[2]);
    });
    function at(k){var i=GATHER.indexOf(k);return i<0?(k==="Buy"?9:10):i}
    return Object.keys(g).map(function(k){g[k].l.sort(function(a,b){return c.raw[b.id]-c.raw[a.id]});return g[k]}).sort(function(a,b){return at(a.k)-at(b.k)||a.k.localeCompare(b.k)});
  }
  function skillsOf(c){
    var g={};
    c.order.forEach(function(id){var r=c.crafts[id].r,k=r.t||"No skill needed";(g[k]=g[k]||{max:0,l:[]}).max=Math.max(g[k].max,r.l||0);g[k].l.push(id)});
    return g;
  }

  function renderList(){
    $("list").innerHTML=S.list.map(function(e,i){
      return '<div class="item"><span class="n">'+App.itemLink(e.id)+'</span><input class="q" type="number" min="1" value="'+e.qty+'" data-q="'+i+'" aria-label="Quantity of '+esc(nm(e.id))+'">'+App.saveButton(e.id)+'<button class="sm" data-rm="'+i+'" aria-label="Remove '+esc(nm(e.id))+'">✕</button></div>';
    }).join("")||'<div class="empty">Search for anything you can craft, or try one of these:<div class="links" style="margin-top:10px">'+TRY.filter(function(id){return byOut[id]}).map(function(id){return '<button class="sm" type="button" data-try="'+esc(id)+'">'+esc(nm(id))+'</button>'}).join("")+'</div></div>';
  }
  function renderNeed(c){
    var p=priced(c),f=fees(c),sk=skillsOf(c);
    function stat(n,l){return '<div class="nst"><b>'+n+'</b><span>'+l+'</span></div>'}
    function pill(k,lv){return '<span class="skp" style="--a:'+(App.SKILL_COL[k]||"var(--mute)")+'">'+esc(k)+' <b>'+lv+'</b></span>'}
    var gs=groups(c).filter(function(g){return GATHER.indexOf(g.k)>=0}),cs=Object.keys(sk).filter(function(k){return App.SKILL_COL[k]}).sort(function(a,b){return sk[b].max-sk[a].max});
    $("need").innerHTML='<div class="sts">'+stat(fmt(p.of),'material'+(p.of===1?'':'s')+' to get')+stat(fmt(c.order.length),'thing'+(c.order.length===1?'':'s')+' to craft')+
      stat(fmt(f),'coin in fees')+(p.n?stat(fmt(Math.round(p.t)),'coin of materials'+(p.n<p.of?' ('+p.n+' of '+p.of+' priced)':'')):'')+'</div>'+
      '<div class="skps"><span class="muted">Skill levels you need</span>'+gs.map(function(g){return pill(g.k,g.lv)}).join("")+cs.map(function(k){return pill(k,sk[k].max)}).join("")+'</div>';
  }
  function renderRaw(c){
    var h=groups(c).map(function(g){
      return '<section class="grp shopg" style="--a:'+(App.SKILL_COL[g.k]||"var(--sky)")+'"><header>'+esc(g.k)+(g.lv?'<span class="c">level '+g.lv+'</span>':'')+'</header>'+g.l.map(function(x){
        var id=x.id,gl=x.nodes,sub;
        if(byOut[id]){
          var auto=route.auto.buy.indexOf(id)>=0;
          sub='<div class="muted">'+(auto?'Cheaper than crafting it':route.auto.reagent.indexOf(id)>=0?'Refining reagent':'You chose to buy it')+(auto?'':' <button class="sm" data-craft="'+esc(id)+'">Craft it</button>')+'</div>';
        }else if(gl.length)sub='<details class="nodes"><summary>'+esc(App.plainNode(gl[0].v[0]))+(gl.length>1?' and '+(gl.length-1)+' more':'')+'</summary>'+gl.slice(0,8).map(function(n){return '<div>'+App.nodeLine(n.v)+'</div>'}).join("")+(gl.length>8?'<div>+'+(gl.length-8)+' more</div>':'')+'<div><a href="#/gather/map/'+encodeURIComponent(id)+'">Show on the map</a></div></details>';
        else sub='<div class="muted src">'+(sources?(App.sourceShort(sources[id])||'No shop, loot or quest listed in the game files.'):'Looking up where to get it…')+' '+App.itemLink(id,"Details")+'</div>';
        return '<div class="item"><span class="n">'+App.itemLink(id)+sub+'</span><span class="c">'+fmt(c.raw[id])+'</span></div>';
      }).join("")+'</section>';
    }).join("");
    var extra=Object.keys(c.cat).map(function(id){return '<div class="item"><span class="n">Any '+esc(nm(id))+' <span class="b warn">pick one</span></span><span class="c">'+fmt(c.cat[id])+'</span></div>'}).join("")+
      Object.keys(c.cur).map(function(id){return '<div class="item"><span class="n">'+esc(nm(id))+' <span class="b plain">currency</span></span><span class="c">'+fmt(c.cur[id])+'</span></div>'}).join("");
    if(extra)h+='<section class="grp shopg"><header>Also needed</header>'+extra+'</section>';
    $("raw").innerHTML='<div class="grps wide">'+h+'</div><p class="note">The level on each group is the lowest that reaches everything in it, using the easiest node for each material. Press a node name to see the others.</p>';
  }
  function renderPrices(c){
    var f=fees(c);
    $("prices").innerHTML=Object.keys(c.raw).sort(byName).map(function(id){
      return '<div class="item"><span class="n">'+App.itemLink(id)+' <span class="muted">×'+fmt(c.raw[id])+'</span></span><input class="price" type="number" min="0" step="any" placeholder="each" value="'+(has(id)?esc(S.prices[id]):"")+'" data-p="'+esc(id)+'" aria-label="Price of one '+esc(nm(id))+'"><span class="c lt" data-lt="'+esc(id)+'">'+(has(id)?round(S.prices[id]*c.raw[id]):"–")+'</span></div>';
    }).join("")+'<div class="total"><span>Materials <span class="muted" id="totn"></span></span><span id="tot"></span></div>'+
      (f?'<div class="item"><span class="n muted">Crafting fees, before town tax</span><span class="c">'+fmt(f)+'</span></div>':'')+
      (route.auto.buy.length?'<p class="note">Cheapest route: '+route.auto.buy.map(function(id){return esc(nm(id))}).join(", ")+' '+(route.auto.buy.length>1?'are':'is')+' counted as bought, because the market price you entered is below the cost to craft. Clear that price to craft it instead.</p>':'');
    totals(c);
  }
  function totals(c){
    var p=priced(c);$("tot").textContent=round(p.t);$("totn").textContent=p.n<p.of?"("+p.n+" of "+p.of+" priced)":"";
    root.querySelectorAll("[data-lt]").forEach(function(e){var id=e.dataset.lt;e.textContent=has(id)?round(S.prices[id]*c.raw[id]):"–"});
  }
  function renderFlex(c){
    var ck=Object.keys(c.catUsed).sort(byName);
    $("flex").innerHTML=ck.map(function(id){
      return '<div class="item"><span class="n">'+App.anyPicker(id,route.pick[id],route.auto.pick.indexOf(id)>=0)+'</span><span class="c">×'+fmt(c.catUsed[id])+'</span></div>';
    }).join("");
    $("flexcard").hidden=!ck.length;
  }
  // craft or buy: what each crafted item costs to make, next to the market price you enter
  function renderSteps(c){
    $("steps").innerHTML=c.order.map(function(id){
      var x=c.crafts[id],cc=NWCalc.craftCost(id,costOpt()),mp=S.prices[id],h=has(id);
      var line=cc.each==null?'<span class="muted">Needs prices for '+cc.missing.length+' material'+(cc.missing.length===1?'':'s')+'</span>':
        '<span class="muted">Costs <b>'+round(cc.each)+'</b> to craft</span>'+(h?(+mp<cc.each?' <span class="b buy">buying saves '+round(cc.each-mp)+' each</span>':' <span class="b raw">crafting saves '+round(mp-cc.each)+' each</span>'):'');
      return '<div class="item"><span class="n">'+App.itemLink(id)+' <span class="muted">×'+fmt(x.qty)+(x.r.fee?', fee '+fmt(x.r.fee)+' a craft':'')+'</span><div>'+line+'</div></span>'+
        '<input class="price" type="number" min="0" step="any" placeholder="market" value="'+(h?esc(mp):"")+'" data-mp="'+esc(id)+'" aria-label="Market price of one '+esc(nm(id))+'"><button class="sm" data-buy="'+esc(id)+'" title="Buy this instead of crafting it">Buy</button></div>';
    }).join("")||'<div class="empty">Nothing to craft: everything on the list is bought.</div>';
  }
  function renderSkills(c){
    var g=skillsOf(c),h="";
    Object.keys(g).sort().forEach(function(k){
      var x=g[k];x.l.sort(function(a,b){return (c.crafts[b].r.l||0)-(c.crafts[a].r.l||0)});
      h+='<section class="grp shopg" style="--a:'+(App.SKILL_COL[k]||"var(--mute)")+'"><header>'+esc(k)+'<span class="c">level '+x.max+'</span></header><ul>'+x.l.map(function(id){return '<li><span class="n">'+App.itemLink(id)+'</span><span class="muted">level '+(c.crafts[id].r.l||0)+'</span></li>'}).join("")+'</ul></section>';
    });
    $("skills").innerHTML=h?'<div class="grps">'+h+'</div>':'<div class="empty">No crafting skill needed.</div>';
  }
  function renderStations(c){
    var g={},h="";
    c.order.forEach(function(id){
      var r=c.crafts[id].r,s=(r.s&&r.s[0])?NWCalc.station(r.s[0]):{key:"none",name:"No station listed",tier:0};
      var e=g[s.key]=g[s.key]||{name:s.name,tier:0,l:[]};e.tier=Math.max(e.tier,s.tier);e.l.push({id:id,tier:s.tier,alt:(r.s||[]).slice(1)});
    });
    Object.keys(g).sort(function(a,b){return g[a].name.localeCompare(g[b].name)}).forEach(function(k){
      var x=g[k];
      h+='<section class="grp"><header>'+esc(x.name)+(x.tier?'<span class="c">tier '+x.tier+'+</span>':'')+'</header><ul>'+x.l.map(function(e){return '<li><span class="n">'+App.itemLink(e.id)+'</span><span class="c">×'+fmt(c.crafts[e.id].times)+'</span>'+(e.alt.length?'<span class="muted">or '+e.alt.map(function(s){return esc(stLabel(s))}).join(", ")+'</span>':'')+'</li>'}).join("")+'</ul></section>';
    });
    $("stations").innerHTML=h?'<div class="grps">'+h+'</div><p class="note">Crafts listed in the order of the steps. "Tier 2+" means a tier 2 station or better.'+App.unsure("Read from the station number in the recipe data. A few rare station names are best guesses.")+'</p>':'<div class="empty">No station needed.</div>';
  }
  function treeNode(n,depth){
    var label='<span class="tq">'+fmt(n.qty)+'×</span><span class="nm">'+esc(n.kind==="cat"?"Any "+nm(n.id):nm(n.id))+(n.via?' <span class="via">for any '+esc(nm(n.via))+'</span>':'')+'</span>';
    if(n.kind==="craft"){
      var open=n.path in openTree?openTree[n.path]:depth<2,st=(n.r.s||[])[0];
      return '<li><details data-p="'+esc(n.path)+'"'+(open?' open':'')+'><summary>'+label+'<span class="b craft">craft ×'+fmt(n.times)+(st?' at '+esc(stLabel(st)):'')+'</span></summary><ul>'+n.kids.map(function(k){return treeNode(k,depth+1)}).join("")+'</ul></details></li>';
    }
    var b={raw:'<span class="b raw">gather / raw</span>',buy:'<span class="b buy">bought</span>',cur:'<span class="b plain">currency</span>',cat:'<span class="b warn">pick one</span>'}[n.kind];
    if(n.kind==="raw"&&!App.nodesFor(n.id).length)b='<span class="b plain">raw, other source</span>';
    return '<li><div class="leaf '+n.kind+'">'+label+b+'</div></li>';
  }
  function render(){
    renderList();
    var c=calc(),any=c.tree.length>0;
    renderFlex(c);$("out").hidden=!any;if(!any)return;
    flow.set(c);renderNeed(c);renderRaw(c);renderPrices(c);renderSteps(c);renderSkills(c);renderStations(c);
    $("tree").innerHTML='<ul class="tree">'+c.tree.map(function(n){return treeNode(n,0)}).join("")+'</ul>';
  }
  function setPrice(id,v){if(v==="")delete S.prices[id];else S.prices[id]=parseFloat(v)||0;App.save()}
  function setAll(open){root.querySelectorAll("#tree details").forEach(function(d){d.open=open;openTree[d.dataset.p]=open})}

  App.attachSearch($("target"),$("sugg"),function(id){
    App.addToList(id,Math.max(1,parseInt($("qty").value,10)||1));
    $("target").value="";$("qty").value=1;render();$("target").focus();
  },{craftOnly:true});
  $("list").addEventListener("click",function(e){
    var t=e.target.closest("[data-try]");if(t){App.addToList(t.dataset.try,1);render();return}
    var b=e.target.closest("[data-rm]");if(!b)return;S.list.splice(+b.dataset.rm,1);App.save();render();
  });
  $("list").addEventListener("change",function(e){var i=e.target.dataset.q;if(i==null)return;S.list[+i].qty=Math.max(1,parseInt(e.target.value,10)||1);App.save();render()});
  // while typing, refresh everything except the price list itself so the box keeps its focus
  $("prices").addEventListener("input",function(e){var id=e.target.dataset.p;if(id==null)return;setPrice(id,e.target.value);var c=calc();totals(c);renderSteps(c);renderNeed(c)});
  $("prices").addEventListener("change",function(e){
    var id=e.target.dataset.p;if(id==null)return;
    // a price can change the cheapest route: redraw once the box is left, then give focus back to wherever it went
    setTimeout(function(){if(!root.isConnected)return;var a=document.activeElement,k=a&&a.dataset&&(a.dataset.p!=null?["p",a.dataset.p]:a.dataset.mp!=null?["mp",a.dataset.mp]:null);render();
      if(k){var el=root.querySelector("[data-"+k[0]+'="'+CSS.escape(k[1])+'"]:not(details)');if(el)el.focus()}},0);
  });
  $("raw").addEventListener("click",function(e){var b=e.target.closest("[data-craft]");if(!b)return;var id=b.dataset.craft;delete S.buy[id];S.craft[id]=1;App.save();render()});
  $("steps").addEventListener("click",function(e){var b=e.target.closest("[data-buy]");if(!b)return;var id=b.dataset.buy;S.buy[id]=1;delete S.craft[id];App.save();render()});
  $("steps").addEventListener("change",function(e){
    var id=e.target.dataset.mp;if(id==null)return;
    setPrice(id,e.target.value);render();
    var el=$("steps").querySelector('[data-mp="'+CSS.escape(id)+'"]');if(el)el.focus();
  });
  $("copyraw").addEventListener("click",function(){
    var c=calc(),b=this,txt=Object.keys(c.raw).sort(function(a,z){return c.raw[z]-c.raw[a]}).map(function(id){return c.raw[id]+" x "+nm(id)}).join("\n");
    if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){b.textContent="Copied"},function(){b.textContent="Copy failed"});
  });
  $("flex").addEventListener("change",function(e){
    var cat=e.target.dataset&&e.target.dataset.anypick;if(cat==null)return;
    App.setPick(cat,e.target.value);render();
    var el=$("flex").querySelector('[data-anypick="'+CSS.escape(cat)+'"]');if(el)el.focus();
  });
  $("tree").addEventListener("toggle",function(e){var d=e.target;if(d.dataset&&d.dataset.p)openTree[d.dataset.p]=d.open},true);
  $("expall").addEventListener("click",function(){setAll(true)});
  $("colall").addEventListener("click",function(){setAll(false)});
  render();
  // where to get materials that no node drops (loaded once, then the list refreshes)
  App.loadJSON("sources.json").then(function(s){sources=s;if(root.isConnected&&S.list.length)renderRaw(calc())}).catch(function(){});
}});
})();
