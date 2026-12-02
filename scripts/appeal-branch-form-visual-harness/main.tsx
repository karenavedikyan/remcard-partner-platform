import { createRoot } from "react-dom/client";
import { HarnessApp } from "./HarnessApp";
import "./harness.css";

createRoot(document.getElementById("root")!).render(<HarnessApp />);
