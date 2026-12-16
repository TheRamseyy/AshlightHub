// Gather > Map: pick materials and see every spot in Aeternum where a node that can drop them spawns.
// Spots, zone names and the list of picture tiles come from tools/build_map.py (data/map/), the pictures are the
// game's own world map (img/map/). Drag to move; scroll, pinch or use the buttons to zoom; point at or tap a dot.
(function(){
"use strict";
var esc=App.esc,fmt=App.fmt,nm=App.nm,S=App.state;
var WORLD=14336,LAND=[1500,0,14336,10500];// the playable zones sit inside LAND; "show all" frames it
var COLS=["#ff5d73","#5ce1e6","#ffd166","#b79cff","#7bd389","#ff9f45","#f78fe0","#4cc9f0","#d4f584","#ffffff"];
var MAXPICK=6,index=null,nodes={},pics={};
function ver(){return "?v="+(document.documentElement.dataset.v||"")}
function json(f){return fetch("data/map/"+f+".json"+ver()).then(function(r){if(!r.ok)throw new Error(f);return r.json()})}
// "Ore Vein Orichalcum Large" -> "Orichalcum Vein", so every size of a node is one entry
function plain(n){return n.replace(/\s+(Tiny|Small|Medium|Large|Huge|Skillgate)\b/,"").replace(/^Ore Vein (.+)$/,"$1 Vein")}
function loadIndex(){return index?Promise.resolve(index):json("index").then(function(j){return index=j})}
function loadNode(id){return nodes[id]?Promise.resolve(nodes[id]):json(encodeURIComponent(id)).then(function(j){return nodes[id]=j})}

App.page("gather/map",{title:"Map",needsData:true,render:function(root,param){
  var D=App.data,G=D.G,lc={};
  Object.keys(D.N).forEach(function(id){lc[id.toLowerCase()]=id});
  // every material some node can drop, by name
  var items=Object.keys(G.b).map(function(k){return lc[k]}).filter(Boolean).sort(function(a,b){return nm(a).localeCompare(nm(b))});
  var byName={};items.forEach(function(id){byName[nm(id).toLowerCase()]=id});
  var picks=(param?param.split(","):S.mapItems).filter(function(id,i,a){return items.indexOf(id)>=0&&a.indexOf(id)===i}).slice(0,MAXPICK);
  if(!picks.length)picks=["OreT1"];

  root.innerHTML='<h1>Map of Aeternum</h1><p class="sub">Add the materials you are after to see where their nodes spawn. Drag to move, scroll or pinch to zoom, and point at a dot for its name and coordinates.'+
    App.unsure("Spots come from the Season 10 world files. Not all of them are active at the same time, some may belong to events or quests, and Project Azoth may place things differently.")+'</p>'+
    '<div class="mapl"><aside class="card glass mapside"><label class="mlab">Add a material<input type="search" id="mq" list="mlist" autocomplete="off" placeholder="e.g. Iron Ore"></label>'+
    '<datalist id="mlist">'+items.map(function(id){return '<option value="'+esc(nm(id))+'">'}).join("")+'</datalist><div id="mpicks" class="mpicks"></div><p class="muted" id="mmsg" role="status"></p><div id="mleg"><p class="loading">Loading…</p></div></aside>'+
    '<div class="mapbox"><canvas id="mc" tabindex="0" role="img" aria-label="Map of Aeternum with spawn spots. Arrow keys move, plus and minus zoom."></canvas><div class="mtip" id="mtip" hidden></div><div class="mxy" id="mxy" aria-hidden="true"></div>'+
    '<div class="mzoom"><button type="button" class="sm" data-z="1.6" aria-label="Zoom in">+</button><button type="button" class="sm" data-z="0.625" aria-label="Zoom out">−</button><button type="button" class="sm" data-z="0" aria-label="Show the whole map">⤢</button></div></div></div>';

  var $=function(i){return root.querySelector("#"+i)},cv=$("mc"),ctx=cv.getContext("2d"),box=cv.parentNode,tip=$("mtip");
  var W=0,H=0,z=0,cx=0,cy=0,layers=[],raf=0,seq=0;
  function fitZ(){return Math.min(W/(LAND[2]-LAND[0]),H/(LAND[3]-LAND[1]))}
  function fit(){z=fitZ();cx=(LAND[0]+LAND[2])/2;cy=(LAND[1]+LAND[3])/2;draw()}
  function size(){
    var r=box.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),first=!W;if(!r.width)return;
    W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(first)fit();else draw();
  }
  function sx(x){return (x-cx)*z+W/2}
  function sy(y){return (cy-y)*z+H/2}// y runs north, the screen runs down
  // one picture tile, loaded the first time it is on screen
  function pic(lv,k){var p=pics[lv+k];if(!p){var a=k.split("_"),pad=function(n){return ("00"+n).slice(-3)};p=pics[lv+k]=new Image();p.src="img/map/map_l"+lv+"_y"+pad(a[0])+"_x"+pad(a[1])+".webp"}
    if(!p.complete)p.addEventListener("load",draw,{once:true});return p.complete&&p.naturalWidth?p:null}
  function level(lv,step){
    if(!index)return;
    index.t[lv].forEach(function(k){
      var a=k.split("_"),x=sx(+a[1]*256),y=sy(+a[0]*256+step),s=step*z;// tile numbers count 256 m squares from the south-west
      if(x>W||y>H||x+s<0||y+s<0)return;
      var im=pic(lv,k);if(im)ctx.drawImage(im,x,y,s+.6,s+.6);
    });
  }
  function dot(col,r){var c=document.createElement("canvas"),n=c.width=c.height=(r+2)*4,g=c.getContext("2d");g.scale(2,2);g.arc(r+2,r+2,r,0,7);g.fillStyle=col;g.fill();g.lineWidth=1.5;g.strokeStyle="#05080f";g.stroke();c.r=n/4;return c}
  function draw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)}
  function paint(){
    if(!cv.isConnected||!W)return;
    ctx.fillStyle="#08111c";ctx.fillRect(0,0,W,H);
    level("4",2048);if(z*Math.min(2,window.devicePixelRatio||1)>.5)level("3",1024);
    layers.forEach(function(l){
      if(!l.on||!l.d)return;
      var p=l.d.p,g=l.d.g,r=Math.max(3,Math.min(7,2.4+z*9)),s=g?Math.max(1.5,g*z*.8):0,im=g?null:dot(l.col,r);
      ctx.globalAlpha=g?.4:1;ctx.fillStyle=l.col;
      for(var i=0;i<p.length;i+=2){var X=sx(p[i]),Y=sy(p[i+1]);if(X<-9||Y<-9||X>W+9||Y>H+9)continue;
        if(g)ctx.fillRect(X-s/2,Y-s/2,s,s);else ctx.drawImage(im,X-im.r,Y-im.r,im.r*2,im.r*2)}
    });
    ctx.globalAlpha=1;ctx.textAlign="center";ctx.lineJoin="round";
    if(index)index.z.forEach(function(t){var X=sx(t[2]),Y=sy(t[3]),f=W<520?10:13;
      ctx.strokeStyle="rgba(5,8,15,.85)";ctx.lineWidth=4;ctx.fillStyle="#f3e9cf";ctx.font="600 "+f+"px Bahnschrift,'Segoe UI',sans-serif";ctx.strokeText(t[0],X,Y);ctx.fillText(t[0],X,Y);
      if(t[1]>1&&W>=520){ctx.font="11px 'Segoe UI',sans-serif";ctx.fillStyle="#b9c2da";ctx.strokeText("level "+t[1]+"+",X,Y+14);ctx.fillText("level "+t[1]+"+",X,Y+14)}});
  }
  function zoomAt(mx,my,f){var wx=cx+(mx-W/2)/z,wy=cy-(my-H/2)/z;z=Math.min(1.6,Math.max(fitZ()*.8,z*f));cx=wx-(mx-W/2)/z;cy=wy+(my-H/2)/z;keep();draw()}
  function keep(){cx=Math.max(0,Math.min(WORLD,cx));cy=Math.max(0,Math.min(WORLD,cy))}
  // the visible dot nearest to a point on screen
  function near(mx,my,max){
    var best=null,bd=max*max;
    layers.forEach(function(l){if(!l.on||!l.d)return;var p=l.d.p;for(var i=0;i<p.length;i+=2){var dx=sx(p[i])-mx,dy=sy(p[i+1])-my,d=dx*dx+dy*dy;if(d<bd){bd=d;best={l:l,x:p[i],y:p[i+1]}}}});
    return best;
  }
  function showTip(b){
    if(!b){tip.hidden=true;return}
    tip.innerHTML='<b>'+esc(b.l.name)+'</b><span>'+esc(b.l.skill)+(b.l.lv?' '+b.l.lv:'')+(b.l.d.g?', common in this area':'')+'</span><span>'+b.x+', '+b.y+'</span><span class="muted">'+b.l.items.map(function(i){return esc(nm(i))}).join(", ")+'</span>';
    tip.hidden=false;var X=sx(b.x),Y=sy(b.y);tip.style.left=Math.max(4,Math.min(W-tip.offsetWidth-4,X+12))+"px";tip.style.top=Math.max(4,Math.min(H-tip.offsetHeight-4,Y+12))+"px";
  }

  function legend(){
    $("mpicks").innerHTML=picks.map(function(id){return '<span class="mpick">'+App.itemLink(id)+'<button type="button" data-rm="'+esc(id)+'" aria-label="Remove '+esc(nm(id))+'">✕</button></span>'}).join("");
    $("mleg").innerHTML=layers.length?'<ul class="mlegl">'+layers.map(function(l,i){
      return '<li><label><input type="checkbox" data-l="'+i+'"'+(l.on?' checked':'')+(l.n?'':' disabled')+'><i style="background:'+l.col+'"></i><span><b>'+esc(l.name)+'</b><small class="muted">'+esc(l.skill)+' '+l.lv+(l.n?', '+fmt(l.n)+(l.g?' areas':' spots'):', not on the map')+(picks.length>1?' · '+l.items.map(function(x){return esc(nm(x))}).join(", "):'')+'</small></span></label></li>';
    }).join("")+'</ul>':'<p class="muted">No open-world node drops this. Open the item to see where else it comes from.</p>';
  }
  function load(){
    var my=++seq;S.mapItems=picks.slice();App.save();showTip(null);
    var h="gather/map/"+picks.map(encodeURIComponent).join(",");history.replaceState(null,"","#/"+h);App.lastRoute(h);
    return loadIndex().then(function(ix){
      // one layer per kind of node: sizes of the same node, and materials it shares, go together
      var by={};
      picks.forEach(function(id){(G.b[id.toLowerCase()]||[]).forEach(function(g){
        var v=G.n[g];if(!v)return;var name=plain(v[0]),k=name+"|"+v[1],l=by[k]=by[k]||{name:name,skill:v[1],lv:v[2],ids:[],items:[],n:0,on:true};
        l.lv=Math.min(l.lv,v[2]);if(l.items.indexOf(id)<0)l.items.push(id);if(ix.n[g]&&l.ids.indexOf(g)<0){l.ids.push(g);l.n+=ix.n[g]}
      })});
      var L=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return (b.n>0)-(a.n>0)||a.lv-b.lv||a.name.localeCompare(b.name)});
      L.forEach(function(l,i){l.col=COLS[i%COLS.length]});
      return Promise.all(L.map(function(l){return Promise.all(l.ids.map(loadNode)).then(function(ds){
        if(ds.length){l.g=Math.max.apply(null,ds.map(function(d){return d.g}));l.d={g:l.g,p:[].concat.apply([],ds.map(function(d){return d.p}))}}
      })})).then(function(){if(my!==seq)return;layers=L;legend();draw()});
    }).catch(function(e){if(my===seq)$("mleg").innerHTML='<p class="err">Map data did not load ('+esc(e.message)+'). Check your connection and reload the page.</p>'});
  }

  function add(v){
    var id=byName[v.trim().toLowerCase()];if(!id)return false;
    var m=picks.indexOf(id)>=0?nm(id)+" is already on the map.":picks.length>=MAXPICK?"That is the most the map shows at once ("+MAXPICK+"). Remove one first.":"";
    $("mmsg").textContent=m;$("mq").value="";if(!m){picks.push(id);load()}return true;
  }
  // choosing from the list fires "input" with the full name; Enter or leaving the box fires "change"
  $("mq").addEventListener("input",function(e){if(e.inputType==="insertReplacementText"||!e.inputType)add(e.target.value)});
  $("mq").addEventListener("change",function(e){var v=e.target.value;if(v.trim()&&!add(v))$("mmsg").textContent="No gathering node drops “"+v.trim()+"”. Pick a name from the list."});
  $("mpicks").addEventListener("click",function(e){var b=e.target.closest("[data-rm]");if(!b)return;$("mmsg").textContent="";if(picks.length===1){$("mmsg").textContent="Add another material before removing the last one.";return}picks.splice(picks.indexOf(b.dataset.rm),1);load()});
  $("mleg").addEventListener("change",function(e){var i=e.target.dataset.l;if(i!=null){layers[+i].on=e.target.checked;showTip(null);draw()}});
  root.querySelector(".mzoom").addEventListener("click",function(e){var b=e.target.closest("[data-z]");if(!b)return;showTip(null);if(+b.dataset.z)zoomAt(W/2,H/2,+b.dataset.z);else fit()});
  cv.addEventListener("wheel",function(e){e.preventDefault();var r=cv.getBoundingClientRect();showTip(null);zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002))},{passive:false});
  cv.addEventListener("keydown",function(e){
    var k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(k){e.preventDefault();cx+=k[0]*80/z;cy+=k[1]*80/z;keep();draw()}else if(e.key==="+"||e.key==="=")zoomAt(W/2,H/2,1.4);else if(e.key==="-")zoomAt(W/2,H/2,1/1.4);
  });
  // one finger or the mouse drags, two fingers pinch, a tap without moving picks the nearest dot
  var pt={},moved=0,hov=0;
  function at(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  cv.addEventListener("pointerdown",function(e){if(!Object.keys(pt).length)moved=0;pt[e.pointerId]=at(e);cv.setPointerCapture(e.pointerId)});
  cv.addEventListener("pointermove",function(e){
    var m=at(e),o=pt[e.pointerId],ids=Object.keys(pt);
    if(o){
      if(ids.length>1){var q=pt[ids.filter(function(i){return +i!==e.pointerId})[0]],d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(m[0]-q[0],m[1]-q[1]);if(d0>0)zoomAt((m[0]+q[0])/2,(m[1]+q[1])/2,d1/d0);moved=99}
      else{cx-=(m[0]-o[0])/z;cy+=(m[1]-o[1])/z;keep();draw();moved+=Math.abs(m[0]-o[0])+Math.abs(m[1]-o[1])}
      pt[e.pointerId]=m;if(moved>6)showTip(null);
    }else if(e.pointerType==="mouse"){cancelAnimationFrame(hov);hov=requestAnimationFrame(function(){var b=near(m[0],m[1],10);showTip(b);cv.style.cursor=b?"pointer":""})}
    $("mxy").textContent=Math.round(cx+(m[0]-W/2)/z)+", "+Math.round(cy-(m[1]-H/2)/z);
  });
  function up(e){if(pt[e.pointerId]&&moved<=6&&e.type==="pointerup"){var m=at(e);showTip(near(m[0],m[1],e.pointerType==="mouse"?10:22))}delete pt[e.pointerId]}
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  cv.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse"&&!pt[e.pointerId])showTip(null)});
  new ResizeObserver(size).observe(box);
  load();
}});
})();
