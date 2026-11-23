import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { LazyMotion, MotionConfig } from "motion/react";
import "./index.css";
import { createAppRouter } from "./router.jsx";

import AuthProvider from "./providers/AuthProvider.jsx";
import QueryProvider from "./providers/QueryProvider.jsx";
import AuthPromptProvider from "./providers/AuthPromptProvider.jsx";
import ComposerProvider from "./providers/ComposerProvider.jsx";
import ThemeProvider from "./theme/ThemeProvider.jsx";
import ToastProvider from "./components/toast/ToastProvider.jsx";
import ServerGate from "./components/common/ServerGate.jsx";
import { removeStaticSeo } from "./seo/removeStaticSeo.js";

// The providers sit inside the router's root route, because some of them navigate
const router = createAppRouter((pages) => (
  <ThemeProvider>
    {/* Animation features load in their own chunk after first paint; components use the light `m` element */}
    <LazyMotion features={() => import("./motion-features.js").then((module) => module.default)} strict>
      {/* "user": movement and springs switch off when the system asks for reduced motion */}
      <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <QueryProvider>
            <AuthPromptProvider>
              <ComposerProvider>
                <ServerGate>{pages}</ServerGate>
              </ComposerProvider>
            </AuthPromptProvider>
          </QueryProvider>
        </AuthProvider>
      </ToastProvider>
      </MotionConfig>
    </LazyMotion>
  </ThemeProvider>
));

// Pages declare their own tags from here on (see seo/Seo.jsx)
removeStaticSeo();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
