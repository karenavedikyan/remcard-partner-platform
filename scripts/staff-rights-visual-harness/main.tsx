import { createRoot } from "react-dom/client";
import { HarnessApp } from "./HarnessApp";
import "../../src/app/globals.css";

const root = document.getElementById("root");
if (root) createRoot(root).render(<HarnessApp />);