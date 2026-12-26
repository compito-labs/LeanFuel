const vapidPrivate = (process.env.VAPID_PRIVATE || '').trim();
const serviceAccountRaw = (process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();

function fail(reason) {
  console.error(
    'notify failed: ' + reason +
    ' (VAPID_PRIVATE length=' + vapidPrivate.length +
    ', FIREBASE_SERVICE_ACCOUNT length=' + serviceAccountRaw.length + ')'
  );
  process.exit(1);
}

if (!vapidPrivate) fail('VAPID_PRIVATE is missing or empty after trimming whitespace');
if (!serviceAccountRaw) fail('FIREBASE_SERVICE_ACCOUNT is missing or empty after trimming whitespace');

let serviceAccount;
try {
  serviceAccount = JSON.parse(serviceAccountRaw);
} catch (e) {
  fail('FIREBASE_SERVICE_ACCOUNT is not valid JSON after trimming whitespace: ' + e.message);
}

const admin = require('firebase-admin');
const webpush = require('web-push');

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://hmimi-ad68c-default-rtdb.europe-west1.firebasedatabase.app'
  });
} catch (e) {
  fail('Firebase initialization failed: ' + e.message);
}

try {
  webpush.setVapidDetails(
    'mailto:admin@leanfuel.app',
    'BAJjd1IpBogBJ4RTZ6JFHyal0vB6C1UKMXGlbE1FfDmS5bucBrZTJuCkrE-DQtZRygjPdLDVWIL6PR81p1iTtl8',
    vapidPrivate
  );
} catch (e) {
  fail('VAPID setup failed (check the private key value): ' + e.message);
}

(async () => {
  const db = admin.database();
  const snap = await db.ref('pushClients').once('value');
  const clients = snap.val() || {};
  // Algeria time (UTC+1)
  const now = new Date(Date.now() + 3600e3);
  const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const hm = now.toISOString().slice(11, 16);
  console.log('notify run at', hm, 'Algeria time, clients:', Object.keys(clients).length);

  for (const [id, c] of Object.entries(clients)) {
    if (!c.times) continue;
    for (const t of c.times) {
      const parts = String(t.time || '').split(':');
      if (parts.length !== 2) continue;
      const tMin = Number(parts[0]) * 60 + Number(parts[1]);
      if (!Number.isFinite(tMin)) continue;
      // Window: meal time within the last 15 minutes (cron runs every 15 min
      // and GitHub may delay it, so exact-minute matching misses meals).
      const diff = (nowMin - tMin + 1440) % 1440;
      if (diff < 15) {
        const title = 'FORMA — ' + t.label;
        const body = 'وجبتك جاهزة في خطتك';
        const payload = JSON.stringify({ title, body });
        try {
          if (c.sub) await webpush.sendNotification(c.sub, payload);
          else if (c.token) await admin.messaging().send({ token: c.token, notification: { title, body } });
          else { console.log('skip', id, t.label, 'no subscription or token'); continue; }
          console.log('sent', id, t.label, 'scheduled', t.time);
        } catch (e) {
          console.log('fail', id, t.label, e.message);
        }
      }
    }
  }
  process.exit(0);
})().catch(e => fail('unexpected error: ' + e.message));
