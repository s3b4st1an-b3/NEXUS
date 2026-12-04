{{flutter_js}}
{{flutter_build_config}}
window.addEventListener("flutter-first-frame", () => document.getElementById("nexus-loading")?.remove(), {once:true});
_flutter.loader.load({config:{canvasKitBaseUrl:new URL("canvaskit/",document.baseURI).href}});
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));}
