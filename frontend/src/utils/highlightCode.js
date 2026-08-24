import hljs from 'highlight.js/lib/core';

import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import java from 'highlight.js/lib/languages/java';
import cpp from 'highlight.js/lib/languages/cpp';
import c from 'highlight.js/lib/languages/c';
import csharp from 'highlight.js/lib/languages/csharp';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import kotlin from 'highlight.js/lib/languages/kotlin';
import swift from 'highlight.js/lib/languages/swift';
import sql from 'highlight.js/lib/languages/sql';
import bash from 'highlight.js/lib/languages/bash';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('java', java);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c', c);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('go', go);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('kotlin', kotlin);
hljs.registerLanguage('swift', swift);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('bash', bash);

const ALIASES = {
  js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  py: 'python', python3: 'python', 'c++': 'cpp', cplusplus: 'cpp',
  cs: 'csharp', 'c#': 'csharp', golang: 'go', rs: 'rust', sh: 'bash', shell: 'bash',
};

function normalizeLanguage(langHint) {
  if (!langHint) return null;
  const key = langHint.trim().toLowerCase();
  const resolved = ALIASES[key] || key;
  return hljs.getLanguage(resolved) ? resolved : null;
}

export function highlightCode(code, langHint) {
  const language = normalizeLanguage(langHint);
  try {
    if (language) {
      const result = hljs.highlight(code, { language, ignoreIllegals: true });
      return { html: result.value, language };
    }
    const result = hljs.highlightAuto(code);
    return { html: result.value, language: result.language || null };
  } catch (err) {
    const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return { html: escaped, language: null };
  }
}
