import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { insertDoc, listDocs, removeDoc, updateDoc } from "@/lib/records";

type TodoRow = {
  id: string;
  data: { title?: string; done?: boolean };
  created_at: string;
};

type Todo = {
  id: string;
  title: string;
  done: boolean;
  created_at: string;
};

const TODO_COLLECTION = "todos";

export default function TodoSandboxPage() {
  return (
    <div className="px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold">Records Sandbox</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Use this page during development to verify the Supabase site records helpers.
            Everything here reads and writes documents in the <code className="rounded bg-slate-900/10 px-1.5 py-0.5 text-xs dark:bg-white/10">{TODO_COLLECTION}</code> collection
            scoped to your current <code className="rounded bg-slate-900/10 px-1.5 py-0.5 text-xs dark:bg-white/10">NEXT_PUBLIC_SITE_ID</code>.
          </p>
        </header>
        <TodoSandbox />
      </div>
    </div>
  );
}

function TodoSandbox() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [backgroundLoading, setBackgroundLoading] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const normalize = useCallback((rows: TodoRow[]): Todo[] => {
    return rows.map(row => ({
      id: row.id,
      title: row.data.title ?? "",
      done: Boolean(row.data.done),
      created_at: row.created_at,
    }));
  }, []);

  const loadTodos = useCallback(async (background = false) => {
    if (background) {
      setBackgroundLoading(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const rows = await listDocs<TodoRow>(TODO_COLLECTION, { orderDesc: true, limit: 50 });
      if (isMounted.current) {
        setTodos(normalize(rows));
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (isMounted.current) {
        if (background) {
          setBackgroundLoading(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, [normalize]);

  useEffect(() => {
    isMounted.current = true;
    void loadTodos();
    return () => {
      isMounted.current = false;
    };
  }, [loadTodos]);

  const handleCreate = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const title = newTitle.trim();
      if (!title) {
        return;
      }

      setPendingId("new");
      setError(null);

      try {
        await insertDoc(TODO_COLLECTION, { title, done: false });
        setNewTitle("");
        await loadTodos(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setPendingId(null);
      }
    },
    [loadTodos, newTitle],
  );

  const handleToggle = useCallback(
    async (todo: Todo) => {
      setPendingId(todo.id);
      setError(null);

      try {
        await updateDoc(TODO_COLLECTION, todo.id, { title: todo.title, done: !todo.done });
        await loadTodos(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setPendingId(null);
      }
    },
    [loadTodos],
  );

  const handleRemove = useCallback(
    async (todo: Todo) => {
      setPendingId(todo.id);
      setError(null);

      try {
        await removeDoc(TODO_COLLECTION, todo.id);
        await loadTodos(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setPendingId(null);
      }
    },
    [loadTodos],
  );

  const handleRefresh = useCallback(() => {
    setError(null);
    void loadTodos(true);
  }, [loadTodos]);

  const stateLabel = useMemo(() => {
    if (loading) return "Loading todos...";
    if (backgroundLoading) return "Refreshing...";
    if (pendingId) return "Applying changes...";
    return "";
  }, [backgroundLoading, loading, pendingId]);

  const disabled = loading || Boolean(pendingId);

  return (
    <section className="w-full rounded-lg border border-dashed border-slate-400/70 bg-white/10 p-6 shadow-sm backdrop-blur dark:border-slate-600/70 dark:bg-slate-900/30">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Site Records Sandbox</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Collection:
            <code className="ml-1 rounded bg-slate-900/10 px-1.5 py-0.5 text-xs dark:bg-white/10">{TODO_COLLECTION}</code>
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm font-medium shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          disabled={loading || backgroundLoading || Boolean(pendingId)}
        >
          Refresh
        </button>
      </header>

      <form onSubmit={handleCreate} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={newTitle}
          onChange={event => setNewTitle(event.target.value)}
          placeholder="What needs to be done?"
          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:focus:border-indigo-400 dark:focus:ring-indigo-400"
          disabled={disabled}
        />
        <button
          type="submit"
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || !newTitle.trim()}
        >
          Add
        </button>
      </form>

      {stateLabel && <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{stateLabel}</p>}

      {error && (
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {!loading && todos.length === 0 && (
          <li className="rounded-md border border-slate-200 bg-white px-3 py-4 text-sm text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No todos yet. Add one to create a record for this site.
          </li>
        )}

        {todos.map(todo => (
          <li
            key={todo.id}
            className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 py-3 shadow-sm transition hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500"
          >
            <button
              type="button"
              onClick={() => handleToggle(todo)}
              className="flex flex-1 items-center gap-3 text-left"
              disabled={Boolean(pendingId)}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                  todo.done
                    ? "border-indigo-500 bg-indigo-500 text-white"
                    : "border-slate-300 text-slate-400 dark:border-slate-600"
                }`}
              >
                {todo.done ? "✓" : ""}
              </span>
              <span
                className={`flex-1 text-sm ${
                  todo.done ? "line-through text-slate-400" : "text-slate-700 dark:text-slate-200"
                }`}
              >
                {todo.title || "Untitled"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleRemove(todo)}
              className="rounded-md border border-transparent px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-900/40"
              disabled={Boolean(pendingId)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
