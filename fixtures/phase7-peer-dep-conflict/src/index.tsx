// Simple React app that uses @mdx-js/react
// The @mdx-js/react@2.x package has peerDependencies: { "react": ">=16" }
// but in practice, the actual published version pins "react": "^16.0.0 || ^17.0.0 || ^18.0.0"
// which conflicts with react@19.
//
// npm install will fail with:
// npm ERR! ERESOLVE could not resolve
// npm ERR! peer react@">=16" from @mdx-js/react@2.3.0
//
// Resolution options:
// 1. Upgrade @mdx-js/react to v3.x which supports React 19
// 2. Use --legacy-peer-deps (not recommended)
// 3. Add overrides in package.json
// 4. Downgrade react to 18.x

import React from 'react';

interface AppProps {
  title: string;
  children?: React.ReactNode;
}

function App({ title, children }: AppProps): React.ReactElement {
  return (
    <div className="app">
      <header>
        <h1>{title}</h1>
      </header>
      <main>
        {children || <p>Welcome to the app</p>}
      </main>
      <footer>
        <p>Built with React {React.version}</p>
      </footer>
    </div>
  );
}

interface ContentProps {
  markdown: string;
}

function ContentRenderer({ markdown }: ContentProps): React.ReactElement {
  // This component would use @mdx-js/react to render MDX content
  // The dependency conflict prevents this from being installed
  return (
    <div className="content">
      <div dangerouslySetInnerHTML={{ __html: markdown }} />
    </div>
  );
}

function Sidebar(): React.ReactElement {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <nav className="sidebar">
      <button onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Collapse' : 'Expand'}
      </button>
      {expanded && (
        <ul>
          <li>Home</li>
          <li>About</li>
          <li>Blog</li>
          <li>Contact</li>
        </ul>
      )}
    </nav>
  );
}

export { App, ContentRenderer, Sidebar };
export default App;
