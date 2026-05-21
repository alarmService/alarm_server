const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

// Firebase Admin 초기화
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const app = express();
app.use(cors());
app.use(express.json());

// B폰 FCM 토큰 저장소 (메모리)
// 실제 서비스면 DB에 저장해야 하지만 데모는 이걸로 충분
let receiverToken = null;

// POST /register-token
// B폰이 앱 시작 시 자기 FCM 토큰을 서버에 등록
app.post('/register-token', (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'token 없음' });
  receiverToken = token;
  console.log('B폰 토큰 등록됨:', token);
  res.json({ success: true });
});

// POST /alarm/send
// A폰이 호출 → B폰에 FCM 푸시 전송
app.post('/alarm/send', async (req, res) => {
  if (!receiverToken) {
    return res.status(400).json({ error: 'B폰 토큰 없음. B폰 먼저 실행하세요.' });
  }

  try {
    await admin.messaging().send({
      token: receiverToken,
      notification: {
        title: '알람',
        body: 'A가 알람을 보냈습니다.',
      },
      data: {
        alarmActive: 'true',
        sender: 'A',
      },
    });
    console.log('FCM 전송 성공');
    res.json({ success: true });
  } catch (e) {
    console.error('FCM 전송 실패:', e);
    res.status(500).json({ error: e.message });
  }
});

// POST /alarm/dismiss
// B폰이 알람을 끌 때 호출 (A폰에 알림 필요하면 여기서 A폰 토큰으로도 보낼 수 있음)
app.post('/alarm/dismiss', (req, res) => {
  console.log('알람 dismiss 처리');
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`서버 실행 중: port ${PORT}`));