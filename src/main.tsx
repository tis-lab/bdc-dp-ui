import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Button, ThemeProvider } from "@mui/material";
import { BrowserRouter } from "react-router";
import Root from "./Root";

import theme from "./theme/MuiTheme";
/**
 * For migrating to other environment, remove above line and add this line:
 * import { muiTheme as theme } from "@nhlbi/bdcp-frontend"
 */

import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/600.css";
import "@fontsource/public-sans/700.css";
import "@fontsource/merriweather/400.css";
import "@fontsource/merriweather/600.css";
import "@fontsource/merriweather/700.css";
import { browserFetch } from "./contexts/FetchContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";

/** Standalone-only login toggle. Lives in main.tsx, so it never reaches lib/. */
const MOCK_USER = { authenticated: true, username: "dev-user" };
function MockAuthToggle() {
  const { isAuthenticated, authSession, setAuthSession } = useAuth();

  return (
    <Button
      variant="contained"
      size="small"
      onClick={() => setAuthSession(isAuthenticated ? null : MOCK_USER)}
      sx={{
        position: "fixed",
        bottom: 16,
        right: 16,
        zIndex: (t) => t.zIndex.tooltip + 1,
      }}
    >
      {isAuthenticated ? `Log out (${authSession.username})` : "Log in"}
    </Button>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <MockAuthToggle />
        <BrowserRouter>
          <Root fetch={browserFetch} />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
