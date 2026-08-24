function extractCodeforcesProblem() {
  const statement = document.querySelector('.problem-statement');
  const titleEl = statement ? statement.querySelector('.title') : null;

  let title = null;
  if (titleEl) {
    title = titleEl.textContent.trim().replace(/\s+/g, ' ');
  } else {
    title = (document.title || '').split(' - Codeforces')[0].trim();
  }
  if (!title) return null;

  return {
    platform: 'codeforces',
    title,
    url: window.location.href.split('?')[0].split('#')[0],
    difficulty: null,
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'SQUAD_GET_PROBLEM') {
    sendResponse(extractCodeforcesProblem());
  }
  return true;
});
