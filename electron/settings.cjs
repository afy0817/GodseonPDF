'use strict';

// 설정 파일 (userData/settings.json): 언어, 켤 때 새 버전 확인 여부 · 건너뛴 버전.
// 읽지 못하면(없음 · 깨짐) 빈 설정으로 본다. 자동 테스트(tests/update.test.mjs)가 임시 파일로 쓴다.
const fs = require('node:fs');
const path = require('node:path');

/** @param {() => string} fileOf 설정 파일 경로 (userData 는 실행 중에 정해지므로 함수로 받는다) */
function createSettings(fileOf) {
  /** @returns {Record<string, any>} */
  function read() {
    try {
      const value = JSON.parse(fs.readFileSync(fileOf(), 'utf8'));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }

  /** 바꿀 값만 합쳐 쓴다. 값이 undefined 인 키는 지운다 (기본값은 파일에 남기지 않는다) */
  function write(patch) {
    const file = fileOf();
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ ...read(), ...patch }, null, 2));
      return true;
    } catch (err) {
      console.warn('settings:', err);
      return false;
    }
  }

  return { read, write };
}

module.exports = { createSettings };
