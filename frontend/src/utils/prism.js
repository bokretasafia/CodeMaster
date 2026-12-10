import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-sql';

const ALIAS = { js: 'javascript', py: 'python', 'c++': 'cpp', kt: 'kotlin', sh: 'bash', shell: 'bash', html: 'markup', text: null, plaintext: null };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Returns safe HTML (Prism escapes input; unknown languages are escaped manually). */
export function highlight(code, language) {
  const key = language in ALIAS ? ALIAS[language] : language;
  const grammar = key && Prism.languages[key];
  return grammar ? Prism.highlight(code, grammar, key) : esc(code);
}
export default Prism;
