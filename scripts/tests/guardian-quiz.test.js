const { test } = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../../src/guardian-quiz');

test('quiz bank has 45 illustrated cards balanced across math, chinese, and KET english', () => {
  assert.equal(Q.QUESTIONS.length, 45);
  assert.equal(Q.getQuestionsBySubject('math').length, 15);
  assert.equal(Q.getQuestionsBySubject('chinese').length, 15);
  assert.equal(Q.getQuestionsBySubject('english').length, 15);

  const ids = new Set();
  for (const item of Q.QUESTIONS) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    assert.equal(ids.has(item.id), false, `duplicate id: ${item.id}`);
    ids.add(item.id);

    assert.ok(Q.VALID_SUBJECTS.includes(item.subject), `invalid subject: ${item.subject}`);
    assert.ok(item.category && item.category.length >= 4, `missing category: ${item.id}`);
    assert.ok(item.title && item.title.length >= 4, `missing title: ${item.id}`);
    assert.ok(item.svg.startsWith('<svg ') && item.svg.includes('viewBox="0 0 320 140"') && item.svg.endsWith('</svg>'), `invalid svg: ${item.id}`);
    assert.equal(/<image\b|href=["']https?:/i.test(item.svg), false, `no external image inside svg: ${item.id}`);
    assert.ok(item.storyOrContext && item.storyOrContext.length >= 15, `missing context: ${item.id}`);
    assert.ok(item.prompt && item.prompt.length >= 10, `missing prompt: ${item.id}`);
    assert.ok(Array.isArray(item.options) && item.options.length >= 3 && item.options.length <= 4, `invalid options: ${item.id}`);
    assert.ok(Number.isInteger(item.answerIndex) && item.answerIndex >= 0 && item.answerIndex < item.options.length, `invalid answerIndex: ${item.id}`);
    assert.ok(item.hint && item.hint.length >= 8, `missing hint: ${item.id}`);
    assert.ok(item.explanation && item.explanation.length >= 15, `missing explanation: ${item.id}`);
    assert.ok(item.takeawayTitle && item.takeawayText && item.takeawayText.length >= 12, `missing takeaway: ${item.id}`);
  }
});

test('curriculum covers mental-math, Olympiad, Chinese stories/good sentences, and KET themes', () => {
  const mathCats = Q.getQuestionsBySubject('math').map((q) => q.category).join(' ');
  assert.ok(mathCats.includes('速算'), 'math includes mental-math tricks');
  assert.ok(mathCats.includes('奥数'), 'math includes Olympiad problems');

  const cnCats = Q.getQuestionsBySubject('chinese').map((q) => q.category).join(' ');
  assert.ok(cnCats.includes('成语故事'), 'chinese includes idiom stories');
  assert.ok(cnCats.includes('历史小故事'), 'chinese includes history stories');
  assert.ok(cnCats.includes('好词好句'), 'chinese includes good words & sentences');
  assert.ok(cnCats.includes('趣味故事'), 'chinese includes fun fable stories');

  const enCats = Q.getQuestionsBySubject('english').map((q) => q.category).join(' ');
  assert.ok(enCats.includes('KET 路牌告示'), 'english includes KET signs & notices');
  assert.ok(enCats.includes('KET 情景交际'), 'english includes KET everyday conversations');
  assert.ok(enCats.includes('KET 核心语法') && enCats.includes('KET 主题词汇'), 'english includes KET grammar and vocabulary');
});

test('recommendSubject, pickQuestion, and checkAnswer work deterministically', () => {
  assert.equal(Q.recommendSubject({}), 'math');
  assert.equal(Q.recommendSubject({ math: 1, chinese: 0, english: 0 }), 'chinese');
  assert.equal(Q.recommendSubject({ math: 1, chinese: 1, english: 0 }), 'english');
  assert.equal(Q.recommendSubject({ math: 1, chinese: 1, english: 1 }), 'math');

  const allMathIds = Q.getQuestionsBySubject('math').map((q) => q.id);
  const picked = Q.pickQuestion({ subject: 'math', seenIds: allMathIds.slice(0, 14), rand: () => 0 });
  assert.equal(picked.id, allMathIds[14]);

  // When all seen, wraps cleanly while respecting excludeId
  const wrapped = Q.pickQuestion({ subject: 'math', seenIds: allMathIds, excludeId: allMathIds[0], rand: () => 0 });
  assert.notEqual(wrapped.id, allMathIds[0]);

  const right = Q.checkAnswer('math-make100', 1);
  assert.equal(right.valid, true);
  assert.equal(right.correct, true);
  assert.ok(right.takeawayText.includes('整百'));

  const wrong = Q.checkAnswer('math-make100', 0);
  assert.equal(wrong.valid, true);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.answerIndex, 1);

  assert.equal(Q.checkAnswer('non-existent', 0).valid, false);
});

test('shuffleQuestion preserves correct option mapping and checkAnswer accepts live question object', () => {
  const base = Q.getQuestionById('ket-sign-zoo');
  const expectedText = base.options[base.answerIndex];
  const shuffled = Q.shuffleQuestion(base, () => 0.1);
  assert.equal(shuffled.options.length, base.options.length);
  assert.equal(shuffled.options[shuffled.answerIndex], expectedText);
  assert.equal(Q.checkAnswer(shuffled, shuffled.answerIndex).correct, true);
  assert.equal(Q.checkAnswer(shuffled, (shuffled.answerIndex + 1) % shuffled.options.length).correct, false);
});

test('all 8 dynamic math generators produce valid SVG, unique options, and accurate answers', () => {
  const keys = Object.keys(Q.DYNAMIC_MATH_GENERATORS);
  assert.equal(keys.length, 8);
  for (const key of keys) {
    for (const seed of [0.05, 0.42, 0.89]) {
      let step = 0;
      const rand = () => {
        step += 1;
        return (seed + step * 0.17) % 1;
      };
      const dyn = Q.generateDynamicMathQuestion(key, rand);
      assert.ok(dyn, `expected dynamic question for ${key}`);
      assert.equal(dyn.baseId, key);
      assert.match(dyn.id, new RegExp(`^${key}-dyn-\\d+$`));
      assert.ok(dyn.svg.startsWith('<svg ') && dyn.svg.includes('viewBox="0 0 320 140"') && dyn.svg.endsWith('</svg>'));
      assert.equal(new Set(dyn.options).size, dyn.options.length, `unique options for ${key}`);
      assert.ok(dyn.answerIndex >= 0 && dyn.answerIndex < dyn.options.length);
      assert.equal(Q.checkAnswer(dyn, dyn.answerIndex).correct, true);
    }
  }
});

test('pickQuestion prioritizes mistakeIds with isReview flag and getMistakeKetWords maps KET mistakes', () => {
  const reviewed = Q.pickQuestion({
    subject: 'english',
    mistakeIds: ['ket-chat-museum', 'ket-hobby-tennis'],
    rand: () => 0,
  });
  assert.equal(reviewed.isReview, true);
  assert.equal(reviewed.baseId, 'ket-chat-museum');

  const words = Q.getMistakeKetWords(['ket-chat-museum', 'ket-hobby-tennis']);
  assert.ok(words.includes('MUSEUM'));
  assert.ok(words.includes('TENNIS'));
  assert.ok(words.includes('RACKET'));
});
