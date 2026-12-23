// Ashlight Watch offline copy. Keeps the page's own files in the browser so repeat visits open at once,
// and the page still opens without a connection. Nothing about the visitor is stored.
// The page registers this as sw.js?v=<tag>; files with that ?v= tag never change, so their saved copy is always right.
var V=new URL(location).searchParams.get("v")||"0",CACHE="ashlight-watch",
    FILES=["./","css/site.css?v="+V,"js/main.js?v="+V,"data/ashlight.json?v="+V,"img/background.webp"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}));
});
// drop copies from older versions
self.addEventListener("activate",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.keys().then(function(ks){
    return Promise.all(ks.filter(function(r){var v=new URL(r.url).searchParams.get("v");return v&&v!==V}).map(function(r){return c.delete(r)}))
  })}).then(function(){return self.clients.claim()}));
});
function save(req,res){if(res&&res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(req,copy)})}return res}
self.addEventListener("fetch",function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return; // YouTube pictures and the player are left to the browser
  if(u.searchParams.has("v")){ // versioned file: saved copy first
    e.respondWith(caches.match(r).then(function(hit){return hit||fetch(r).then(function(res){return save(r,res)})}));
  }else if(r.mode==="navigate"){ // the page itself: newest from the network, saved copy when offline
    e.respondWith(fetch(r).then(function(res){return save("./",res)}).catch(function(){return caches.match("./")}));
  }else{ // anything else (the background): saved copy now, refreshed in the background
    e.respondWith(caches.match(r).then(function(hit){var net=fetch(r).then(function(res){return save(r,res)});return hit||net}));
  }
});
