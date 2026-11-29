
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/lib/auth";
import type {
  AnalysisResult,
  HealthProfile,
  UploadResult,
} from "@/lib/api";

const STORAGE_PREFIX = "lifeguard.health.user.";

interface Stored {
  profile: HealthProfile | null;
  result: AnalysisResult | null;
  uploads: UploadResult[];
}

interface HealthStoreValue extends Stored {
  ready: boolean;
  saveAssessment: (
    profile: HealthProfile,
    result: AnalysisResult,
  ) => void;
  addUpload: (upload: UploadResult) => void;
  reset: () => void;
}

const empty: Stored = {
  profile: null,
  result: null,
  uploads: [],
};

const HealthContext = createContext<HealthStoreValue | null>(null);

export function HealthStoreProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, ready: authReady } = useAuth();

  const userKey = user?.id
    ? `${STORAGE_PREFIX}${encodeURIComponent(user.id)}`
    : null;

  const [state, setState] = useState<Stored>(empty);
  const [ready, setReady] = useState(false);

  // Load only the health data belonging to the currently signed-in user.
  useEffect(() => {
    if (!authReady) {
      setReady(false);
      return;
    }

    if (!userKey) {
      setState(empty);
      setReady(true);
      return;
    }

    setReady(false);

    try {
      const raw = window.localStorage.getItem(userKey);

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Stored>;

        setState({
          profile: parsed.profile ?? null,
          result: parsed.result ?? null,
          uploads: Array.isArray(parsed.uploads)
            ? parsed.uploads
            : [],
        });
      } else {
        setState(empty);
      }
    } catch (error) {
      console.error("Could not load this user's health data:", error);
      setState(empty);
    } finally {
      setReady(true);
    }
  }, [authReady, userKey]);

  const persist = useCallback(
    (next: Stored) => {
      if (!userKey) {
        console.warn(
          "Health data was not saved because no user is signed in.",
        );
        return;
      }

      try {
        window.localStorage.setItem(userKey, JSON.stringify(next));
        setState(next);
      } catch (error) {
        console.error("Could not save health data:", error);
      }
    },
    [userKey],
  );

  const saveAssessment = useCallback(
    (profile: HealthProfile, result: AnalysisResult) => {
      persist({
        profile,
        result,
        uploads: state.uploads,
      });
    },
    [persist, state.uploads],
  );

  const addUpload = useCallback(
    (upload: UploadResult) => {
      persist({
        ...state,
        uploads: [upload, ...state.uploads].slice(0, 12),
      });
    },
    [persist, state],
  );

  const reset = useCallback(() => {
    persist(empty);
  }, [persist]);

  const value = useMemo<HealthStoreValue>(
    () => ({
      ...state,
      ready: authReady && ready,
      saveAssessment,
      addUpload,
      reset,
    }),
    [
      state,
      authReady,
      ready,
      saveAssessment,
      addUpload,
      reset,
    ],
  );

  return (
    <HealthContext.Provider value={value}>
      {children}
    </HealthContext.Provider>
  );
}

export function useHealthStore() {
  const context = useContext(HealthContext);

  if (!context) {
    throw new Error(
      "useHealthStore must be used inside <HealthStoreProvider>",
    );
  }

  return context;
}
