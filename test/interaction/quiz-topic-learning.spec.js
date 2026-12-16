'use strict';

const { test, expect } = require('@playwright/test');
const emt = require('../../quiz/emt_quiz.json');
const paramedic = require('../../quiz/paramedic_quiz.json');

const utcDate = () => new Date().toISOString().split('T')[0];

async function seedDaily(page, key, questions, topic = null) {
  await page.addInitScript(({ key, questions, topic, date }) => {
    localStorage.setItem(key, JSON.stringify({ date, topic, questions }));
  }, { key, questions, topic, date: utcDate() });
}

async function answerDaily(page, questions) {
  await expect(page.locator('.question-box')).toHaveCount(questions.length);
  await expect(page.locator('.quiz-topic-learning')).toHaveCount(0);
  await page.locator('#submitBtn').click();
  await expect(page.locator('#result')).toContainText(/Answer .* before submitting/);
  for (let i = 0; i < questions.length; i++) {
    const answer = i === 0 ? questions[i].choices.find(c => c !== questions[i].answer) : questions[i].answer;
    await page.locator('.question-box').nth(i).getByRole('radio', { name: answer, exact: true }).check();
  }
  await page.locator('#submitBtn').click();
  await expect(page.locator('#scoreBig')).toHaveText((questions.length - 1) + '/' + questions.length);
  await expect(page.locator('.quiz-topic-learning')).toHaveCount(questions.length);
}

test('daily EMT feedback links match subtopics and preserve the score and keyboard access', async ({ page, request }) => {
  const questions = [
    emt.find(q => q.subtopic === 'Endocrine'),
    emt.find(q => q.subtopic === 'Respiratory Assessment'),
    emt.find(q => q.subtopic === 'Burns' && /body surface area/i.test(q.question)),
    emt.find(q => q.subtopic === 'Mass-Casualty Triage'),
    emt.find(q => q.subtopic === 'Newborn Assessment')
  ];
  await seedDaily(page, 'dailyQuiz_emt_v2', questions);
  await page.goto('/quiz/emt_quiz.html');
  await answerDaily(page, questions);
  const links = page.locator('.quiz-topic-learning a');
  const expected = ['/vitals/bgl.html', '/vitals/respiratory-assessment-visual.html', '/vitals/nines.html', '/start-triage/', '/APGAR/'];
  for (let i = 0; i < expected.length; i++) {
    await expect(links.nth(i)).toHaveAttribute('href', expected[i]);
    expect((await request.get(expected[i])).ok()).toBe(true);
  }
  const first = links.first();
  await expect(first).toHaveAttribute('target', '_blank');
  await first.focus();
  await expect(first).toBeFocused();
  expect((await first.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole('region', { name: 'Study weak areas' }).locator('a')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Study weak areas' }).locator('a')).toHaveAttribute('href', expected[0]);
  const popup = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  const tab = await popup;
  await tab.waitForLoadState('domcontentloaded');
  expect(new URL(tab.url()).pathname).toBe(expected[0]);
  await tab.close();
  await expect(page.locator('#scoreBig')).toHaveText('4/5');
});

test('daily paramedic feedback recovers earlier saved question metadata', async ({ page }) => {
  const selected = [paramedic.find(q => q.subtopic === 'Stroke'), paramedic.find(q => q.subtopic === 'Capnography'), ...paramedic.filter(q => !['Stroke', 'Capnography'].includes(q.subtopic)).slice(0,3)];
  const legacy = selected.map(({ question, choices, answer, reason }) => ({ question, choices, answer, reason }));
  await seedDaily(page, 'dailyQuiz_paramedic_v2', legacy);
  await page.goto('/quiz/paramedic_quiz.html');
  await answerDaily(page, selected);
  await expect(page.locator('.quiz-topic-learning a').nth(0)).toHaveAttribute('href', '/vitals/stroke.html');
  await expect(page.locator('.quiz-topic-learning a').nth(1)).toHaveAttribute('href', '/vitals/capno.html');
});

test('timed practice exam adds learning to review only after submission and supports retry', async ({ page }) => {
  await page.goto('/quiz/emt_practice_exam.html');
  await page.locator('[data-mode="quick"]').click();
  await page.locator('#startBtn').click();
  await expect(page.locator('#questionMeta')).toHaveText('Question 1 of 20');
  await expect(page.locator('.quiz-topic-learning')).toHaveCount(0);
  await page.once('dialog', dialog => dialog.accept());
  await page.locator('#finishBtn').click();
  await expect(page.locator('#resultsSummary')).toContainText('0/20');
  await expect(page.locator('#reviewList details')).toHaveCount(20);
  await expect(page.locator('#reviewList .quiz-topic-learning a')).toHaveCount(20);
  await page.locator('#reviewList details summary').first().click();
  await expect(page.locator('#reviewList details').first().locator('.quiz-topic-learning a')).toBeVisible();
  await expect(page.locator('#weakLinks a').first()).toBeVisible();
  await page.locator('#retryBtn').click();
  await expect(page.locator('#setupPanel')).toBeVisible();
  await expect(page.locator('#resultsPanel')).toBeHidden();
});

test('all mapped resources resolve and avoid redirect-only legacy scenario paths', async ({ page, request }) => {
  await page.goto('/quiz/emt_quiz.html');
  const mapped = await page.evaluate(questions => {
    return questions.map(q => window.EMSQuizLearning.resourceFor(q));
  }, [...emt, ...paramedic]);
  const destinations = [...new Set(mapped.map(r => r.href))];
  expect(destinations.length).toBeGreaterThan(10);
  for (const href of destinations) {
    expect(href).toMatch(/^\/(?!\/)/);
    expect(href).not.toContain('visual-patient');
    expect((await request.get(href)).ok()).toBe(true);
  }
});
