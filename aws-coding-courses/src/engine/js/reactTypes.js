// React trial: the type packages a .tsx page needs, and where they come from.
// Pinned like TS_VERSION: the browser loads them from the CDN, the tests from disk.
export const REACT_VERSION = '19.3.1';
export const REACT_TYPES = { '@types/react': '19.3.3', '@types/react-dom': '19.3.0' };
export const REACT_RUNTIME_PATH = `/practice/react-${REACT_VERSION}.development.js`;

// Package file -> path the compiler resolves ("react" -> /node_modules/@types/react/index.d.ts)
export const REACT_TYPE_FILES = [
  ['@types/react', 'index.d.ts'],
  ['@types/react', 'global.d.ts'],
  ['@types/react', 'jsx-runtime.d.ts'],
  ['@types/react', 'jsx-dev-runtime.d.ts'],
  ['@types/react-dom', 'index.d.ts'],
  ['@types/react-dom', 'client.d.ts'],
];

// csstype is ~960 KB of CSS property names; a learner's style={{ … }} only needs it to exist
export const CSSTYPE_STUB = 'export interface Properties<TLength = (string & {}) | 0, TTime = string & {}> { [property: string]: any }\nexport interface PropertiesHyphen<TLength = (string & {}) | 0, TTime = string & {}> { [property: string]: any }\nexport type Property = any;\n';

export const loadReactTypes = async (read) => {
  // Vite's client types declare CSS imports the same way
  const out = { '/node_modules/csstype/index.d.ts': CSSTYPE_STUB, '/typings/react-page.d.ts': "declare module '*.css';\n" };
  await Promise.all(REACT_TYPE_FILES.map(async ([pkg, file]) => {
    out[`/node_modules/${pkg}/${file}`] = await read(pkg, REACT_TYPES[pkg], file);
  }));
  return out;
};

export const reactTypesCdn = (pkg, version, file) => `https://cdn.jsdelivr.net/npm/${pkg}@${version}/${file}`;
