import { createRoot } from "react-dom/client";
import App from "./App.jsx";

// No StrictMode: the bundle mounts App directly, and the Gantt drag handlers
// and the Excel write-back effect are not written for double invocation.
createRoot(document.getElementById("root")).render(<App />);
