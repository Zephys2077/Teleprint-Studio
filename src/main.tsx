import { createRoot } from "react-dom/client";
import App, { loadApp } from "./App";
import { SceneLoadError } from "./art/prepareScene";

const root = createRoot(document.getElementById("root")!);
loadApp()
  .then((props) => root.render(<App {...props} />))
  .catch(error => {
    if (!(error instanceof SceneLoadError)) { root.render(<App />); return; }
    root.render(<main className="studio-opening" role="alert">
      <p>{error.message}</p>
      <button type="button" onClick={() => location.reload()}>Reload studio</button>
    </main>);
  });
