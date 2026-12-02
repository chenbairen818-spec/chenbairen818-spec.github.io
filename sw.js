"use strict";
var CACHE="mainline30-v3";
var FILES=["./","./index.html","./data.js","./app.js","./manifest.json","./icon.svg"];
self.addEventListener("install",function(event){event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(FILES);}));self.skipWaiting();});
self.addEventListener("activate",function(event){event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}));self.clients.claim();});
self.addEventListener("fetch",function(event){if(event.request.method!=="GET")return;event.respondWith(fetch(event.request).then(function(response){if(response&&response.status===200&&new URL(event.request.url).origin===location.origin){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put(event.request,copy);});}return response;}).catch(function(){return caches.match(event.request).then(function(found){return found||caches.match("./index.html");});}));});
