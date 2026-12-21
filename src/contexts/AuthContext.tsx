import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import PropTypes from "prop-types";

const AuthContext = createContext(null);

const hasAuthenticatedFlag = (session) =>
  session?.authenticated === true ||
  (typeof session?.authenticated === "string" &&
    session.authenticated.trim().toLowerCase() === "true");

const isAuthenticatedSession = (session) => {
  if (!session || typeof session !== "object") {
    return false;
  }
  if (!hasAuthenticatedFlag(session)) {
    return false;
  }
  const username =
    typeof session.username === "string" ? session.username.trim() : "";
  return username.length > 0 && username.toLowerCase() !== "anonymoususer";
};

const policyActivityTime = (session) => {
  const value = Number(session?.sessionPolicy?.lastActivityAt);
  return Number.isFinite(value) ? value : -Infinity;
};

const policyLoginTime = (session) => {
  const value = Number(session?.sessionPolicy?.authenticatedAt);
  return Number.isFinite(value) ? value : -Infinity;
};

const policyServerTime = (session) => {
  const value = Number(session?.sessionPolicy?.serverNow);
  return Number.isFinite(value) ? value : -Infinity;
};

const isOlderSession = (nextSession, currentSession, timeOf) => {
  const nextTime = timeOf(nextSession);
  const currentTime = timeOf(currentSession);
  return (
    nextTime < currentTime ||
    (nextTime === currentTime &&
      policyServerTime(nextSession) < policyServerTime(currentSession))
  );
};

const resolveAuthSession = (currentSession, nextSession) => {
  const currentGeneration = currentSession?.sessionPolicy?.generation;
  const sameGeneration =
    currentGeneration &&
    currentGeneration === nextSession?.sessionPolicy?.generation;
  const sessionToApply =
    sameGeneration && hasAuthenticatedFlag(nextSession)
      ? { ...currentSession, ...nextSession }
      : nextSession;
  if (!isAuthenticatedSession(sessionToApply)) {
    return { authenticated: false };
  }
  const nextGeneration = sessionToApply?.sessionPolicy?.generation;
  if (currentGeneration && !nextGeneration) {
    return {
      ...currentSession,
      ...sessionToApply,
      sessionPolicy: currentSession.sessionPolicy,
    };
  }
  if (currentGeneration && nextGeneration) {
    const timeOf =
      currentGeneration === nextGeneration
        ? policyActivityTime
        : policyLoginTime;
    if (isOlderSession(sessionToApply, currentSession, timeOf)) {
      return currentSession;
    }
  }
  return sessionToApply;
};

export function AuthProvider({ children, initialSession = null }) {
  const [authSessionState, setAuthSessionState] = useState(
    isAuthenticatedSession(initialSession)
      ? initialSession
      : { authenticated: false },
  );
  const [isLoading, setIsLoading] = useState(true);
  const authSession = authSessionState;
  const setAuthSession = useCallback((nextSession) => {
    setAuthSessionState((currentSession) =>
      resolveAuthSession(currentSession, nextSession),
    );
  }, []);
  const isAuthenticated = isAuthenticatedSession(authSession);
  const value = useMemo(
    () => ({
      isAuthenticated,
      authSession,
      setAuthSession,
      isLoading,
      setIsLoading,
    }),
    [isAuthenticated, authSession, setAuthSession, isLoading, setIsLoading],
  );

  return createElement(AuthContext.Provider, { value }, children);
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
  initialSession: PropTypes.object,
};

export function useAuth() {
  return useContext(AuthContext);
}
