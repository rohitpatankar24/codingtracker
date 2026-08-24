function extractGfgProblem() {
  const titleTag = document.title || '';
  const title = titleTag.split('|')[0].trim();
  if (!title) return null;

  const bodyText = document.body ? document.body.innerText : '';
  let difficulty = null;
  const diffMatch = bodyText.match(/Difficulty:\s*(Basic|Easy|Medium|Hard)/i);
  if (diffMatch) {
    difficulty = diffMatch[1].charAt(0).toUpperCase() + diffMatch[1].slice(1).toLowerCase();
  }

  return {
    platform: 'gfg',
    title,
    url: window.location.href.split('?')[0].split('#')[0],
    difficulty,
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'SQUAD_GET_PROBLEM') {
    sendResponse(extractGfgProblem());
  }
  return true;
});
