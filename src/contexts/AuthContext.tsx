import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

/**
 * Standalone-app only mock. Not exported from src/index.ts.
 */

export interface SessionPolicy {
  generation?: string;
  authenticatedAt?: number | string;
  lastActivityAt?: number | string;
  serverNow?: number | string;
}

export interface AuthSession {
  authenticated: boolean | string;
  username?: string;
  sessionPolicy?: SessionPolicy;
  [key: string]: unknown;
}

export interface AuthContextValue {
  isAuthenticated: boolean;
  authSession: AuthSession;
  setAuthSession: (nextSession: AuthSession | null | undefined) => void;
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const UNAUTHENTICATED: AuthSession = { authenticated: false };

const AuthContext = createContext<AuthContextValue | null>(null);

const hasAuthenticatedFlag = (
  session: AuthSession | null | undefined,
): boolean =>
  session?.authenticated === true ||
  (typeof session?.authenticated === "string" &&
    session.authenticated.trim().toLowerCase() === "true");

export const isAuthenticatedSession = (
  session: AuthSession | null | undefined,
): session is AuthSession => {
  if (!session || typeof session !== "object") return false;
  if (!hasAuthenticatedFlag(session)) return false;
  const username =
    typeof session.username === "string" ? session.username.trim() : "";
  return username.length > 0 && username.toLowerCase() !== "anonymoususer";
};

const normalize = (session: AuthSession | null | undefined): AuthSession =>
  isAuthenticatedSession(session) ? session : UNAUTHENTICATED;

interface AuthProviderProps {
  children: ReactNode;
  initialSession?: AuthSession | null;
}

export function AuthProvider({
  children,
  initialSession = null,
}: AuthProviderProps) {
  const [authSession, setAuthSessionState] = useState<AuthSession>(() =>
    normalize(initialSession),
  );
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = isAuthenticatedSession(authSession);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated,
      authSession,
      setAuthSession: (next) => setAuthSessionState(normalize(next)),
      isLoading,
      setIsLoading,
    }),
    [isAuthenticated, authSession, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
