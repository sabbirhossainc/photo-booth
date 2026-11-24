import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import "./dialog.css";
import App from "./App.jsx";

import PostProvider from "./providers/PostProvider.jsx";
import AuthProvider from "./providers/AuthProvider.jsx";
import PortalProvider from "./providers/PortalProvider.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <PortalProvider>
        <AuthProvider>
          <PostProvider>
            <App />
          </PostProvider>
        </AuthProvider>
      </PortalProvider>
    </BrowserRouter>
  </StrictMode>
);
