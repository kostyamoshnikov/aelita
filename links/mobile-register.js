if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/links/mobile-sw.js', {scope:'/links/',updateViaCache:'none'}).catch(()=>{});
