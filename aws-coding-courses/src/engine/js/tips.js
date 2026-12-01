// Plain-English tips for common JavaScript errors, shown under the error
// in the console. Shared by the runner and the page preview.
export const TIPS = [
  // React pages (tested against the compiled message, before its CommonJS names are cleaned up)
  [/\(0\s*,\s*react_1\.[\w$]+\) is not a function/, 'React has no export by that name. Check its spelling and capitals: useState, useEffect, useRef, useMemo...'],
  [/react_dom_1\.(default\.)?(render|hydrate|unmountComponentAtNode|findDOMNode) is not a function/, 'ReactDOM.render was removed in React 19. Use createRoot: import { createRoot } from \'react-dom/client\', then createRoot(document.getElementById(\'root\')).render(<App />).'],
  [/Too many re-renders/, 'Setting state while rendering starts the render again, forever. Change state in an event handler or an effect, and give onClick a function: onClick={() => setN(n + 1)}, not onClick={setN(n + 1)}.'],
  [/Element type is invalid/, 'A component you render is undefined: usually the import doesn\'t match the export. `export default function App` is imported as `import App from \'./App\'`; `export function CardList` as `import { CardList } from \'./CardList\'`.'],
  [/Target container is not a DOM element/, 'createRoot didn\'t get an element: check the id in document.getElementById(\'root\') against index.html (<div id="root">).'],
  [/Objects are not valid as a React child/, 'JSX can show text, numbers and elements, not a whole object. Show one of its properties ({card.front}), or turn a list into elements with map.'],
  [/Cannot (read|set) propert(y|ies) of (undefined|null)/, 'Something on the left of the dot is undefined or null: often querySelector found nothing (check the selector), a missing key, or a missing return. Print it to see what you really have; `?.` reads safely: obj?.name.'],
  [/is not defined$/, 'JavaScript doesn\'t know that name. Check the spelling (capitals count), and that it\'s declared or imported before it\'s used.'],
  [/is not a function/, 'That value isn\'t a function. Check the name, and that you imported it: { name } in braces for named exports.'],
  [/Assignment to constant variable/, 'A `const` can\'t be given a new value. Use `let` for values that change.'],
  [/is not valid JSON|Unexpected token .* JSON|Unexpected end of JSON input|JSON\.parse/, 'This text isn\'t valid JSON. Print it first: it\'s often an error page, an empty string, or already an object.'],
  [/^SyntaxError/, 'JavaScript couldn\'t read the code. Look for a missing bracket, brace, quote or comma, especially near the end of what you last changed.'],
  [/Cannot use import statement|Unexpected token 'export'/, 'Imports and exports only work at the top level of a file, not inside a function or block.'],
  [/await is only valid/, '`await` only works inside an `async` function (or at the top level of a module).'],
  [/Failed to fetch/, 'The request got no answer: the address doesn\'t exist or the server is down. Check the URL, and catch the error so the program can carry on.'],
];
