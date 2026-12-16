// Gather > Map: every gathering node and place in Aeternum, in lists you tick on and off.
// Nodes: data/map/<node>.json and index.json (tools/build_map.py). Towns, shrines, expeditions, chests and so on, and the
// zone borders: places.json (tools/build_places.py). The pictures are the game's own world map (img/map/).
// #/gather/map/<item id> ticks just the nodes that can drop that item.
(function(){
"use strict";
var esc=App.esc,fmt=App.fmt,nm=App.nm,S=App.state;
var WORLD=14336,LAND=[1500,0,14336,10500];// the zones sit inside LAND; "show all" frames it
var START={"c:town":1,"c:exp":1,"c:shrine":1,"c:raid":1,borders:1,names:1};// ticked the first time
var index=null,places=null,nodes={},pics={};
// simple marks (24 x 24) and colours for places; nodes are plain coloured dots
var ICON={town:["M3 11 12 4l9 7v9h-6v-6H9v6H3z","#F0D9A0"],shrine:["M12 2c3 4 5 6 5 10a5 5 0 0 1-10 0c0-4 2-6 5-10z","#63DCE0"],exp:["M5 21V10a7 7 0 0 1 14 0v11h-4v-8H9v8z","#FF9A5C"],
  raid:["M12 2l3 7 7 .6-5.3 4.700L18.400 22 12 18l-6.400 4 1.700-7.700L2 9.600 9 9z","#FF6B6B"],trial:["M12 2 20 12 12 22 4 12z","#7FB8F0"],
  elite:["M12 3a8 8 0 0 0-8 8c0 3 1.500 5 4 6v4h8v-4c2.500-1 4-3 4-6a8 8 0 0 0-8-8zM8.500 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM15.500 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z","#FF8080"],
  tower:["M7 22V9H5V4h3v2h2.500V4h3v2H16V4h3v5h-2v13z","#C9D3D6"],poi:["M6 22V3h12l-3 4.500 3 4.500H8v10z","#B9C7B0"],trade:["M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4 3.500 4-3.500 4-3.500-4z","#FFD27A"],
  store:["M3 8l9-5 9 5v9l-9 5-9-5z","#D6B48A"],fish:["M2 12c4-6 11-7 15-1l5-4v10l-5-4c-4 6-11 5-15-1z","#6FC3FF"],st:["M3 7h18v3c-4 0-6 2-6 4l3 4v2H6v-2l3-4c0-3-2-4-6-4z","#E3C27A"],
  chest:["M4 10a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1H4zm0 3h6v3h4v-3h6v6H4z","#FFC857"]};
ICON.named=[ICON.elite[0],"#E7A3A3"];
var VARY={fish1:"#8FD3A8",fish3:"#FFD27A",crate:"#C2A98A",chestelite:"#FF9A5C",camp:"#9BB58A",cursed:"#63DCE0",cocoon:"#D8D8D8",buried:"#E8E07A"};
function mark(id){var k=ICON[id]?id:/^fish/.test(id)?"fish":/^st_/.test(id)?"st":"chest";return [ICON[k][0],VARY[id]||ICON[k][1]]}

function ver(){return "?v="+(document.documentElement.dataset.v||"")}
function json(f){return fetch("data/map/"+f+".json"+ver()).then(function(r){if(!r.ok)throw new Error(f);return r.json()})}
// "Ore Vein Orichalcum Large" -> "Orichalcum Vein", so every size of a node is one entry
function plain(n){return n.replace(/^FL /,"").replace(/\s+(Tiny|Small|Medium|Large|Huge|Skillgate)\b/,"").replace(/^Ore Vein (.+)$/,"$1 Vein")}

App.page("gather/map",{title:"Map",needsData:true,render:function(root,param){
  var G=App.data.G,layers=[],by={},W=0,H=0,z=0,cx=0,cy=0,raf=0,hi=null;
  root.innerHTML='<h1>Map of Aeternum</h1><p class="sub">Tick what you want to see. Search finds a material, a node or a place by name.'+
    App.unsure("Spots come from the Season 10 world files. They show where things can appear, not what is up right now; some belong to events or quests, and Project Azoth may place things differently.")+'</p>'+
    '<div class="mapl"><aside class="card glass mapside"><label class="mlab"><span class="vh">Search the map</span><input type="search" id="mq" autocomplete="off" placeholder="Search: Iron Ore, Hemp, Amrine…"></label>'+
    '<div class="mtools"><button type="button" class="sm" id="mnone">Untick all</button><button type="button" class="sm" id="mreset">Starting view</button></div><div id="mhits"></div><div id="mlist"><p class="loading">Loading the map…</p></div></aside>'+
    '<div class="mapbox"><canvas id="mc" tabindex="0" role="img" aria-label="Map of Aeternum. Arrow keys move, plus and minus zoom."></canvas><div class="mtip" id="mtip" hidden></div><div class="mxy" id="mxy" aria-hidden="true"></div>'+
    '<div class="mzoom"><button type="button" class="sm" data-z="1.6" aria-label="Zoom in">+</button><button type="button" class="sm" data-z="0.625" aria-label="Zoom out">−</button><button type="button" class="sm" data-z="0" aria-label="Show the whole map">⤢</button></div></div></div>';
  var $=function(i){return root.querySelector("#"+i)},cv=$("mc"),ctx=cv.getContext("2d"),box=cv.parentNode,tip=$("mtip");

  // ---- what is ticked (saved in this browser)
  if(!S.mapOn||!S.mapOn.set)S.mapOn=Object.assign({set:1},START);
  function on(k){return !!S.mapOn[k]}
  function set(k,v){if(v)S.mapOn[k]=1;else delete S.mapOn[k]}

  // ---- layers: one per kind of node, one per kind of place
  function build(){
    var kinds={},drops={};
    Object.keys(G.b).forEach(function(it){G.b[it].forEach(function(g){(drops[g]=drops[g]||[]).push(it)})});
    Object.keys(index.n).forEach(function(g){
      var v=G.n[g],n=plain(v[0]),k="r:"+v[1]+"|"+n,l=kinds[k]=kinds[k]||{k:k,g:v[1],n:n,lv:v[2],ids:[],c:0,items:{}};
      l.lv=Math.min(l.lv,v[2]);l.ids.push(g);l.c+=index.n[g];(drops[g]||[]).forEach(function(i){l.items[i]=1});
    });
    var R=Object.keys(kinds).map(function(k){return kinds[k]}).sort(function(a,b){return a.lv-b.lv||a.n.localeCompare(b.n)});
    R.forEach(function(l,i){l.col="hsl("+Math.round(i*137.5%360)+" 78% 64%)"});
    var C=places.cats.map(function(c){var m=mark(c.id),pts=c.p;return {k:"c:"+c.id,id:c.id,g:c.g,n:c.n,lv:0,c:pts.length,pts:pts,path:new Path2D(m[0]),svg:m[0],col:m[1],items:{},d:{g:0,p:[].concat.apply([],pts.map(function(q){return [q[0],q[1]]}))}}});
    layers=R.concat(C);layers.forEach(function(l){by[l.k]=l});
  }
  var GROUPS=["Mining","Logging","Harvesting","Skinning","Fishing","Places","Towns","Crafting stations","Chests","Monsters"];
  function need(){// load the node files of what is ticked
    var L=layers.filter(function(l){return on(l.k)&&!l.d&&l.ids});
    return Promise.all(L.map(function(l){return Promise.all(l.ids.map(function(id){return nodes[id]||(nodes[id]=json(encodeURIComponent(id)))})).then(function(ds){
      l.d={g:Math.max.apply(null,ds.map(function(d){return d.g})),p:[].concat.apply([],ds.map(function(d){return d.p}))};
    })})).then(draw,function(e){$("mhits").innerHTML='<p class="err">Some spots did not load ('+esc(e.message)+'). Check your connection and tick it again.</p>'});
  }

  // ---- the lists
  var open={};
  function row(l,extra){
    return '<label class="mrow"><input type="checkbox" data-k="'+esc(l.k)+'"'+(on(l.k)?' checked':'')+'>'+(l.svg?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" fill="'+l.col+'" d="'+l.svg+'"/></svg>':'<i style="background:'+l.col+'"></i>')+
      '<span>'+esc(l.n)+(extra?'<small>'+extra+'</small>':'')+'</span><em>'+(l.lv?'lvl '+l.lv+' · ':'')+fmt(l.c)+'</em></label>';
  }
  function list(){
    var q=$("mq").value.trim().toLowerCase(),h="";
    if(q.length>1){
      // a material name matches the nodes that can drop it
      var mats={};Object.keys(App.data.N).forEach(function(id){if(nm(id).toLowerCase().indexOf(q)>=0)mats[id.toLowerCase()]=nm(id)});
      var m=layers.map(function(l){var d=Object.keys(l.items).filter(function(i){return mats[i]}).map(function(i){return mats[i]});return {l:l,d:d,s:l.n.toLowerCase().indexOf(q)>=0}}).filter(function(x){return x.s||x.d.length});
      m.sort(function(a,b){return a.l.lv-b.l.lv||a.l.n.localeCompare(b.l.n)});
      var pl=[];places.cats.forEach(function(c){c.p.forEach(function(p){if(p[2]&&p[2].toLowerCase().indexOf(q)>=0&&pl.length<12&&!pl.some(function(o){return o.p[2]===p[2]&&o.c===c}))pl.push({c:c,p:p})})});
      h=(m.length?'<h3>Show on the map</h3>'+m.slice(0,40).map(function(x){return row(x.l,x.d.length?'can drop '+esc(x.d.slice(0,3).join(", "))+(x.d.length>3?' and '+(x.d.length-3)+' more':''):'')}).join(""):'')+
        (pl.length?'<h3>Go to</h3>'+pl.map(function(o){return '<button type="button" class="mgo" data-x="'+o.p[0]+'" data-y="'+o.p[1]+'" data-c="c:'+esc(o.c.id)+'">'+esc(o.p[2])+'<small>'+esc(o.c.n)+(o.p[3]?', level '+o.p[3]:'')+'</small></button>'}).join(""):'');
      $("mlist").innerHTML=h||'<p class="muted">Nothing matches. Try part of the name.</p>';return;
    }
    h='<label class="mrow"><input type="checkbox" data-k="borders"'+(on("borders")?' checked':'')+'><span>Territory borders</span></label><label class="mrow"><input type="checkbox" data-k="names"'+(on("names")?' checked':'')+'><span>Names on the map</span></label>';
    h+=GROUPS.map(function(g){
      var L=layers.filter(function(l){return l.g===g});if(!L.length)return "";
      var n=L.filter(function(l){return on(l.k)}).length;
      return '<details class="mgrp" data-g="'+g+'"'+(open[g]||open[g]==null&&n?' open':'')+'><summary><b>'+g+'</b><small>'+n+' of '+L.length+'</small><span><button type="button" class="sm" data-all="'+g+'" aria-label="Tick all '+g+'">All</button><button type="button" class="sm" data-none="'+g+'" aria-label="Untick all '+g+'">None</button></span></summary>'+L.map(function(l){return row(l)}).join("")+'</details>';
    }).join("");
    $("mlist").innerHTML=h;
  }
  function changed(){App.save();showTip(null);list();draw();need()}

  // ---- drawing
  function fitZ(){return Math.min(W/(LAND[2]-LAND[0]),H/(LAND[3]-LAND[1]))}
  function fit(){z=fitZ();cx=(LAND[0]+LAND[2])/2;cy=(LAND[1]+LAND[3])/2;draw()}
  function size(){
    var r=box.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),first=!W;if(!r.width)return;
    W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(first)fit();else draw();
  }
  function sx(x){return (x-cx)*z+W/2}
  function sy(y){return (cy-y)*z+H/2}// y runs north, the screen runs down
  function pic(lv,k){var p=pics[lv+k];if(!p){var a=k.split("_"),pad=function(n){return ("00"+n).slice(-3)};p=pics[lv+k]=new Image();p.src="img/map/map_l"+lv+"_y"+pad(a[0])+"_x"+pad(a[1])+".webp"}
    if(!p.complete)p.addEventListener("load",draw,{once:true});return p.complete&&p.naturalWidth?p:null}
  function level(lv,step){
    index.t[lv].forEach(function(k){
      var a=k.split("_"),x=sx(+a[1]*256),y=sy(+a[0]*256+step),s=step*z;// tile numbers count 256 m squares from the south-west
      if(x>W||y>H||x+s<0||y+s<0)return;
      var im=pic(lv,k);if(im)ctx.drawImage(im,x,y,s+.6,s+.6);
    });
  }
  // one mark, drawn once and stamped many times
  function stamp(l,r){
    var c=document.createElement("canvas"),n=(r+2)*2,g;c.width=c.height=n*2;g=c.getContext("2d");g.scale(2,2);
    g.arc(r+2,r+2,r,0,7);g.lineWidth=1.5;
    if(l.path){g.fillStyle="rgba(10,17,19,.93)";g.fill();g.strokeStyle=l.col;g.stroke();g.translate(r+2-r*.64,r+2-r*.64);g.scale(r*1.28/24,r*1.28/24);g.fillStyle=l.col;g.fill(l.path,"evenodd")}
    else{g.fillStyle=l.col;g.fill();g.strokeStyle="#060b0d";g.stroke()}
    c.r=n/2;return c;
  }
  function draw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)}
  function shown(){return layers.filter(function(l){return l.d&&on(l.k)})}
  function text(t,X,Y,f,col){ctx.font=f;ctx.strokeStyle="rgba(5,10,12,.88)";ctx.lineWidth=4;ctx.strokeText(t,X,Y);ctx.fillStyle=col;ctx.fillText(t,X,Y)}
  function paint(){
    if(!cv.isConnected||!W||!index)return;
    ctx.fillStyle="#0b1719";ctx.fillRect(0,0,W,H);
    level("4",2048);if(z*Math.min(2,window.devicePixelRatio||1)>.5)level("3",1024);
    if(places&&on("borders")){ctx.strokeStyle="rgba(240,217,160,.75)";ctx.lineWidth=1.4;ctx.setLineDash([6,5]);ctx.beginPath();
      places.b.forEach(function(b){for(var i=0;i<b.length;i+=2)ctx[i?"lineTo":"moveTo"](sx(b[i]),sy(b[i+1]));ctx.closePath()});ctx.stroke();ctx.setLineDash([])}
    shown().sort(function(a,b){return (b.ids?1:0)-(a.ids?1:0)||b.c-a.c}).forEach(function(l){
      var p=l.d.p,g=l.d.g,many=l.c>1500,r=l.path?Math.max(many?4:7,Math.min(13,(many?3:7)+z*14)):Math.max(3,Math.min(7,2.4+z*9)),s=g?Math.max(1.5,g*z*.8):0,im=g?null:stamp(l,r);
      ctx.globalAlpha=g?.42:1;ctx.fillStyle=l.col;
      for(var i=0;i<p.length;i+=2){var X=sx(p[i]),Y=sy(p[i+1]);if(X<-15||Y<-15||X>W+15||Y>H+15)continue;
        if(g)ctx.fillRect(X-s/2,Y-s/2,s,s);else ctx.drawImage(im,X-im.r,Y-im.r,im.r*2,im.r*2)}
    });
    ctx.globalAlpha=1;ctx.textAlign="center";ctx.lineJoin="round";
    if(on("names")){
      // place names once there is room for them, zone names always
      if(z>.16)shown().forEach(function(l){if(!l.pts||l.c>700)return;l.pts.forEach(function(p){var X=sx(p[0]),Y=sy(p[1]);if(p[2]&&X>-60&&X<W+60&&Y>-9&&Y<H+9)text(p[2],X,Y+23,"11.5px 'Segoe UI',sans-serif",l.col)})});
      index.z.forEach(function(t){var X=sx(t[2]),Y=sy(t[3]);text(t[0],X,Y,"600 "+(W<520?11:15)+"px 'Palatino Linotype',Palatino,Georgia,serif","#F6EBD0");if(t[1]>1&&W>=520)text("level "+t[1]+"+",X,Y+15,"11px 'Segoe UI',sans-serif","#C3CFCF")});
    }
    if(hi){ctx.strokeStyle="#fff";ctx.lineWidth=2.500;ctx.beginPath();ctx.arc(sx(hi[0]),sy(hi[1]),17,0,7);ctx.stroke()}
  }
  function zoomAt(mx,my,f){var wx=cx+(mx-W/2)/z,wy=cy-(my-H/2)/z;z=Math.min(1.6,Math.max(fitZ()*.8,z*f));cx=wx-(mx-W/2)/z;cy=wy+(my-H/2)/z;keep();draw()}
  function keep(){cx=Math.max(0,Math.min(WORLD,cx));cy=Math.max(0,Math.min(WORLD,cy))}
  // the visible mark nearest to a point on screen
  function near(mx,my,max){
    var best=null,bd=max*max;
    shown().forEach(function(l){var p=l.d.p;for(var i=0;i<p.length;i+=2){var dx=sx(p[i])-mx,dy=sy(p[i+1])-my,d=dx*dx+dy*dy;if(d<bd){bd=d;best={l:l,x:p[i],y:p[i+1],i:i/2}}}});
    return best;
  }
  function showTip(b){
    if(!b){tip.hidden=true;return}
    var l=b.l,p=l.pts&&l.pts[b.i],it=Object.keys(l.items).map(function(i){return nm(lc[i]||i)}).sort();
    tip.innerHTML='<b>'+esc(p&&p[2]||l.n)+'</b><span>'+(p?(p[2]?esc(l.n):'')+(p[3]?(p[2]?', ':'')+'level '+p[3]:''):esc(l.g)+(l.lv?', level '+l.lv:''))+(l.d.g?', common in this area':'')+'</span>'+(it.length?'<span class="muted">Can drop '+esc(it.slice(0,6).join(", "))+(it.length>6?' and '+(it.length-6)+' more':'')+'</span>':'')+'<span class="muted">'+b.x+', '+b.y+'</span>';
    tip.hidden=false;var X=sx(b.x),Y=sy(b.y);tip.style.left=Math.max(4,Math.min(W-tip.offsetWidth-4,X+14))+"px";tip.style.top=Math.max(4,Math.min(H-tip.offsetHeight-4,Y+14))+"px";
  }
  var lc={};Object.keys(App.data.N).forEach(function(id){lc[id.toLowerCase()]=id});

  // ---- controls
  $("mq").addEventListener("input",list);
  $("mnone").addEventListener("click",function(){S.mapOn={set:1};if(on("names"))set("names",0);hi=null;changed()});
  $("mreset").addEventListener("click",function(){S.mapOn=Object.assign({set:1},START);open={};hi=null;$("mq").value="";changed();fit()});
  $("mlist").addEventListener("change",function(e){var k=e.target.dataset.k;if(!k)return;set(k,e.target.checked);App.save();showTip(null);draw();need();
    var g=e.target.closest(".mgrp");if(g)g.querySelector("summary small").textContent=g.querySelectorAll("input:checked").length+" of "+g.querySelectorAll("input").length});
  $("mlist").addEventListener("click",function(e){
    var b=e.target.closest("[data-all],[data-none]"),go=e.target.closest(".mgo");
    if(b){e.preventDefault();var g=b.dataset.all||b.dataset.none;layers.forEach(function(l){if(l.g===g)set(l.k,!!b.dataset.all)});open[g]=true;changed()}
    if(go){cx=+go.dataset.x;cy=+go.dataset.y;z=Math.max(z,.45);hi=[cx,cy];set(go.dataset.c,1);App.save();draw();if(innerWidth<821)box.scrollIntoView({block:"center"})}
  });
  $("mlist").addEventListener("toggle",function(e){var g=e.target.dataset&&e.target.dataset.g;if(g)open[g]=e.target.open},true);
  root.querySelector(".mzoom").addEventListener("click",function(e){var b=e.target.closest("[data-z]");if(!b)return;showTip(null);if(+b.dataset.z)zoomAt(W/2,H/2,+b.dataset.z);else fit()});
  cv.addEventListener("wheel",function(e){e.preventDefault();var r=cv.getBoundingClientRect();showTip(null);zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002))},{passive:false});
  cv.addEventListener("keydown",function(e){
    var k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(k){e.preventDefault();cx+=k[0]*80/z;cy+=k[1]*80/z;keep();draw()}else if(e.key==="+"||e.key==="=")zoomAt(W/2,H/2,1.4);else if(e.key==="-")zoomAt(W/2,H/2,1/1.4);
  });
  // one finger or the mouse drags, two fingers pinch, a tap without moving picks the nearest mark
  var pt={},moved=0,hov=0;
  function at(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  cv.addEventListener("pointerdown",function(e){if(!Object.keys(pt).length)moved=0;pt[e.pointerId]=at(e);try{cv.setPointerCapture(e.pointerId)}catch(x){}});
  cv.addEventListener("pointermove",function(e){
    var m=at(e),o=pt[e.pointerId],ids=Object.keys(pt);
    if(o){
      if(ids.length>1){var q=pt[ids.filter(function(i){return +i!==e.pointerId})[0]],d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(m[0]-q[0],m[1]-q[1]);if(d0>0)zoomAt((m[0]+q[0])/2,(m[1]+q[1])/2,d1/d0);moved=99}
      else{cx-=(m[0]-o[0])/z;cy+=(m[1]-o[1])/z;keep();draw();moved+=Math.abs(m[0]-o[0])+Math.abs(m[1]-o[1])}
      pt[e.pointerId]=m;if(moved>6)showTip(null);
    }else if(e.pointerType==="mouse"){cancelAnimationFrame(hov);hov=requestAnimationFrame(function(){var b=near(m[0],m[1],11);showTip(b);cv.style.cursor=b?"pointer":""})}
    $("mxy").textContent=Math.round(cx+(m[0]-W/2)/z)+", "+Math.round(cy-(m[1]-H/2)/z);
  });
  function up(e){if(pt[e.pointerId]&&moved<=6&&e.type==="pointerup"){var m=at(e);showTip(near(m[0],m[1],e.pointerType==="mouse"?11:22))}delete pt[e.pointerId]}
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  cv.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse"&&!pt[e.pointerId])showTip(null)});

  Promise.all([index||json("index"),places||json("places")]).then(function(r){
    index=r[0];places=r[1];build();
    if(param){// opened from an item: only its nodes
      var ids=param.toLowerCase().split(",");S.mapOn={set:1,borders:1,names:1};
      layers.forEach(function(l){if(ids.some(function(i){return l.items[i]}))set(l.k,1)});App.save();
      $("mq").value=ids.length===1?nm(lc[ids[0]]||param):"";
    }
    list();new ResizeObserver(size).observe(box);need();
  }).catch(function(e){$("mlist").innerHTML='<p class="err">The map did not load ('+esc(e.message)+'). Check your connection and reload the page.</p>'});
}});
})();
