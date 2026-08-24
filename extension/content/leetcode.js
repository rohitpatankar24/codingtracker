function extractLeetCodeProblem() {
  const titleTag = document.title || '';
  const title = titleTag.split(' - LeetCode')[0].trim();
  if (!title) return null;

  const bodyText = document.body ? document.body.innerText : '';
  let difficulty = null;
  if (/\bEasy\b/.test(bodyText)) difficulty = 'Easy';
  if (/\bMedium\b/.test(bodyText)) difficulty = 'Medium';
  if (/\bHard\b/.test(bodyText)) difficulty = 'Hard';

  return {
    platform: 'leetcode',
    title,
    url: window.location.href.split('?')[0].split('#')[0],
    difficulty,
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'SQUAD_GET_PROBLEM') {
    sendResponse(extractLeetCodeProblem());
  }
  return true;
});
