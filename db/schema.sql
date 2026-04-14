-- 운세 앱 DB 스키마
-- PostgreSQL

CREATE TABLE IF NOT EXISTS fortune_readings (
  id           SERIAL PRIMARY KEY,
  user_name    VARCHAR(100)  NOT NULL,
  user_ip      VARCHAR(50),
  lucky_score  INTEGER       NOT NULL CHECK (lucky_score BETWEEN 1 AND 100),
  grade        VARCHAR(20)   NOT NULL,
  category     VARCHAR(50)   NOT NULL,
  fortune      TEXT          NOT NULL,
  tip          TEXT          NOT NULL,
  read_date    DATE          NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- 같은 사람이 하루에 한 번만 뽑도록 인덱스 (선택사항 — 제약 걸고 싶으면 UNIQUE 추가)
CREATE INDEX IF NOT EXISTS idx_readings_name_date
  ON fortune_readings (user_name, read_date);

-- 날짜별 조회용
CREATE INDEX IF NOT EXISTS idx_readings_date
  ON fortune_readings (read_date DESC);
