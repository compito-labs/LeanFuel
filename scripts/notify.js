const admin=require('firebase-admin');const webpush=require('web-push');
admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),databaseURL:'https://hmimi-ad68c-default-rtdb.europe-west1.firebasedatabase.app'});
webpush.setVapidDetails('mailto:admin@leanfuel.app','BIgzqePwPq8S1b1smGQRYZqVh_tpLdHL9e1Gdozzy6OHFK6SDcPt-iAa8b--hXKEs2n-PUoyKPrRuHomyesjT1M',process.env.VAPID_PRIVATE||'');
(async()=>{const db=admin.database();const snap=await db.ref('pushClients').once('value');const clients=snap.val()||{};const now=new Date(Date.now()+3600e3);const hm=now.toISOString().slice(11,16);
for(const [id,c] of Object.entries(clients)){if(!c.times)continue;for(const t of c.times){if(t.time===hm){const payload=JSON.stringify({title:'FORMA — '+t.label,body:'وجبتك جاهزة في خطتك'});try{if(c.sub)await webpush.sendNotification(c.sub,payload);else if(c.token)await admin.messaging().send({token:c.token,notification:{title:'FORMA — '+t.label,body:'وجبتك جاهزة في خطتك'}});console.log('sent',id,t.label)}catch(e){console.log('fail',id,e.message)}}}}
process.exit(0)})();
