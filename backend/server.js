require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const pool    = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ────────────────────────────────────────────────
//  운세 데이터
// ────────────────────────────────────────────────
const FORTUNES = [
  {
    category: '✦ 재물운',
    messages: [
      '오늘은 예상치 못한 곳에서 작은 횡재가 찾아올 수 있습니다. 지갑을 잘 간수하세요.',
      '재물의 흐름이 원활합니다. 작은 투자나 저축을 시작하기 좋은 날입니다.',
      '지출보다 수입이 많아지는 하루입니다. 소비는 신중하게 결정하세요.',
      '오래된 거래나 청구가 해결되는 날입니다. 돈의 흐름이 좋아집니다.',
    ],
    tips: [
      '오늘은 지갑 대신 카드를 사용하면 행운이 따릅니다.',
      '북쪽 방향에 있는 가게에서 작은 물건을 구입해보세요.',
      '숫자 3과 7이 오늘의 행운 숫자입니다.',
      '초록색 물건을 몸에 지니면 재물운이 상승합니다.',
    ],
  },
  {
    category: '♡ 애정운',
    messages: [
      '오늘은 주변 사람들과의 관계가 더욱 깊어지는 날입니다. 먼저 연락해 보세요.',
      '새로운 인연이 시작될 수 있습니다. 낯선 장소에서의 만남을 두려워하지 마세요.',
      '소중한 사람에게 진심을 전하기 좋은 날입니다. 용기를 내어 말해보세요.',
      '혼자만의 시간을 통해 자신을 돌아보는 날입니다. 자기 자신을 사랑하세요.',
    ],
    tips: [
      '빨간색 소품을 하나 더하면 매력이 빛납니다.',
      '오늘은 먼저 연락하는 사람이 주도권을 갖습니다.',
      '좋아하는 향수를 살짝 뿌리면 좋은 인상을 남깁니다.',
      '따뜻한 음료를 함께 마시는 자리를 마련해보세요.',
    ],
  },
  {
    category: '◎ 건강운',
    messages: [
      '오늘은 몸과 마음이 모두 활기찬 날입니다. 가벼운 운동으로 에너지를 높이세요.',
      '피로가 쌓일 수 있으니 충분한 수분 섭취와 휴식이 필요합니다.',
      '규칙적인 식사가 오늘의 운을 올려줍니다. 아침을 거르지 마세요.',
      '스트레칭이나 명상으로 마음의 긴장을 풀어주는 것이 좋겠습니다.',
    ],
    tips: [
      '오늘은 계단을 이용하면 건강운이 올라갑니다.',
      '따뜻한 물 한 잔으로 하루를 시작해보세요.',
      '짧은 낮잠이 오후의 집중력을 높여줍니다.',
      '채소 위주의 식사가 오늘 하루를 건강하게 만들어줍니다.',
    ],
  },
  {
    category: '★ 직업운',
    messages: [
      '오늘은 아이디어가 넘치는 날입니다. 평소 미뤄둔 기획을 실행에 옮겨보세요.',
      '동료나 상사의 인정을 받는 날입니다. 평소보다 적극적으로 의견을 표현해보세요.',
      '중요한 결정을 내리기에 적합한 날입니다. 직관을 믿어보세요.',
      '협업에서 빛나는 날입니다. 혼자보다 함께 할 때 더 큰 성과를 냅니다.',
    ],
    tips: [
      '오전 중에 가장 중요한 일을 처리하면 효과적입니다.',
      '오늘은 노란색 문구류가 행운을 불러옵니다.',
      '업무 시작 전 5분 정리가 하루의 효율을 높입니다.',
      '낯선 분야의 자료를 한 편 읽어보면 영감을 얻습니다.',
    ],
  },
  {
    category: '☽ 전체운',
    messages: [
      '오늘 하루는 작은 행복들이 모여 큰 기쁨이 되는 날입니다. 주변을 잘 살펴보세요.',
      '변화를 두려워하지 마세요. 오늘의 변화가 내일의 도약이 됩니다.',
      '감사하는 마음을 품으면 더 많은 행운이 찾아옵니다. 오늘 하루도 소중히 여기세요.',
      '직관이 예리한 날입니다. 중요한 선택에 있어 첫 번째 느낌을 믿어보세요.',
    ],
    tips: [
      '오늘의 행운 아이템은 파란색입니다.',
      '긍정적인 말 한마디가 하루를 바꿉니다.',
      '오늘은 새로운 것을 하나 시도해보세요. 운이 따릅니다.',
      '감사 일기를 쓰면 내일의 운이 더욱 좋아집니다.',
    ],
  },
];

// ────────────────────────────────────────────────
//  점수 산출 로직 (백엔드 전담)
// ────────────────────────────────────────────────

/**
 * 이름 + 오늘 날짜를 시드로 결정적(deterministic) 난수를 생성합니다.
 * 같은 이름은 하루 동안 동일한 점수를 받습니다.
 */
function seededRandom(seed) {
  // xorshift32 변형
  let s = seed >>> 0;
  s ^= s << 13;
  s ^= s >> 17;
  s ^= s << 5;
  return (s >>> 0) / 0xFFFFFFFF;
}

function nameToSeed(name) {
  let hash = 5381;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) + hash) + name.charCodeAt(i);
    hash = hash & hash; // 32bit 정수
  }
  return Math.abs(hash);
}

function calculateLuckyScore(name) {
  const today     = new Date();
  const dateSeed  = today.getFullYear() * 10000
                  + (today.getMonth() + 1) * 100
                  + today.getDate();

  const nameSeed  = nameToSeed(name);
  const combined  = (nameSeed ^ dateSeed) + dateSeed;

  // 기본 점수: 30 ~ 95
  const base      = Math.floor(seededRandom(combined) * 66) + 30;

  // 이름 길이 보정 (짝수면 +2, 홀수면 -1)
  const lengthBonus = name.length % 2 === 0 ? 2 : -1;

  // 요일 보정
  const dayBonus  = [3, 0, 2, 1, 4, 5, 2][today.getDay()]; // 일~토

  const score = Math.min(100, Math.max(1, base + lengthBonus + dayBonus));
  return score;
}

function getGrade(score) {
  if (score >= 90) return '대길 (大吉) ✦✦✦';
  if (score >= 75) return '길 (吉) ✦✦';
  if (score >= 55) return '중길 (中吉) ✦';
  if (score >= 35) return '소길 (小吉)';
  return '주의 (注意)';
}

function pickItem(arr, seed) {
  const idx = Math.floor(seededRandom(seed) * arr.length);
  return arr[Math.abs(idx) % arr.length];
}

// ────────────────────────────────────────────────
//  API 엔드포인트
// ────────────────────────────────────────────────

// POST /api/fortune — 운세 발급 및 DB 저장
app.post('/api/fortune', async (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: '이름을 입력해주세요.' });
  }

  const trimmedName = name.trim().slice(0, 100);
  const userIp      = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

  try {
    // 오늘 이미 조회한 이름이면 기존 결과 반환
    const existing = await pool.query(
      `SELECT lucky_score, grade, category, fortune, tip
       FROM fortune_readings
       WHERE user_name = $1 AND read_date = CURRENT_DATE
       LIMIT 1`,
      [trimmedName]
    );

    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      return res.json({
        luckyScore: row.lucky_score,
        grade:      row.grade,
        category:   row.category,
        fortune:    row.fortune,
        tip:        row.tip,
        cached:     true,
      });
    }

    const luckyScore  = calculateLuckyScore(trimmedName);
    const grade       = getGrade(luckyScore);

    // 카테고리 및 메시지 선택 (이름+날짜 시드 기반)
    const nameSeed    = nameToSeed(trimmedName);
    const today       = new Date();
    const dateSeed    = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const categorySeed = nameSeed ^ (dateSeed * 3);
    const messageSeed  = nameSeed ^ (dateSeed * 7);
    const tipSeed      = nameSeed ^ (dateSeed * 11);

    const fortuneSet  = pickItem(FORTUNES, categorySeed);
    const fortune     = pickItem(fortuneSet.messages, messageSeed);
    const tip         = pickItem(fortuneSet.tips, tipSeed);

    // DB 저장
    await pool.query(
      `INSERT INTO fortune_readings
         (user_name, user_ip, lucky_score, grade, category, fortune, tip, read_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE)`,
      [trimmedName, userIp, luckyScore, grade, fortuneSet.category, fortune, tip]
    );

    res.json({
      luckyScore,
      grade,
      category: fortuneSet.category,
      fortune,
      tip,
      cached: false,
    });
  } catch (err) {
    console.error('운세 처리 오류:', err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
});

// GET /api/readings — 오늘의 운세 기록 조회 (관리용)
app.get('/api/readings', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, user_name, lucky_score, grade, category, fortune, tip, read_date, created_at
       FROM fortune_readings
       WHERE read_date = CURRENT_DATE
       ORDER BY created_at DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (err) {
    console.error('조회 오류:', err);
    res.status(500).json({ error: '서버 오류' });
  }
});

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`서버 시작 → http://localhost:${PORT}`);
});
