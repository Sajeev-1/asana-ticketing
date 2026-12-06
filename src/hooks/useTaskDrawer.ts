import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * The task detail drawer is driven by a `?task=<id>` search param so it can be
 * opened over any view (board, list, calendar, search…) without unmounting the
 * page behind it — and so the URL stays shareable.
 */
export function useTaskDrawer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const openTaskId = searchParams.get("task");

  const openTask = useCallback(
    (taskId: string) => {
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          next.set("task", taskId);
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const closeTask = useCallback(() => {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        next.delete("task");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  return { openTaskId, openTask, closeTask };
}
