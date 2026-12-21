const admin=require('firebase-admin');
admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),databaseURL:'https://hmimi-ad68c-default-rtdb.europe-west1.firebasedatabase.app'});
(async()=>{const db=admin.database();const snap=await db.ref('pushClients').once('value');const clients=snap.val()||{};const now=new Date();const hm=now.toISOString().slice(11,16);
for(const [id,c] of Object.entries(clients)){if(!c.token||!c.times)continue;for(const t of c.times){if(t.time===hm){await admin.messaging().send({token:c.token,notification:{title:'FORMA — '+t.label,body:t.body||'وجبتك جاهزة في خطتك'},webpush:{notification:{icon:'https://compito-labs.github.io/LeanFuel/assets/icons/icon-192.png',vibrate:[200,100,200]}}});console.log('sent',id,t.label)}}}
process.exit(0)})();
