import { useState, useEffect } from "react";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { Board, validate } from "./planner";
import { Btn, PasswordInput, TextInput } from "./ui";
const url = import.meta.env.BACKEND,
  key = import.meta.env.PUBLISHABLE;
const api = url && key ? createClient(url, key) : null;
let seen: { id: string; revision: number } | undefined;
export default function Account({
  board,
  load,
}: {
  board: Board;
  load: (b: Board) => void;
}) {
  const [user, identify] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(true),
    [create, toggle] = useState(false);
  async function run(fn: () => Promise<void>) {
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "Connection failed. Please retry.");
    } finally {
      lock(false);
    }
  }
  async function session() {
    const result = await api!.auth.getSession();
    if (result.error) throw Error(result.error.message);
    identify(result.data.session?.user.id || "");
  }
  useEffect(() => {
    if (api) void run(session);
  }, []);
  if (!api)
    return (
      <p>
        Private saves need the Amplify backend. The example is still available
        without signing in.
      </p>
    );
  async function store(read: boolean) {
    const { data, error } = await api!
      .from("plans")
      .select("revision,board")
      .maybeSingle();
    if (error) throw Error(error.message);
    if (read) {
      if (!data) throw Error("No plan saved yet.");
      validate(data.board);
      seen = { id: user, revision: data.revision };
      load(data.board);
      return;
    }
    if (data && (seen?.id !== user || seen.revision !== data.revision))
      throw Error(
        "A saved plan already exists. Load it before making changes to avoid overwriting it.",
      );
    const revision = (data?.revision || 0) + 1;
    const result = await (
      data
        ? api!
            .from("plans")
            .update({ board, revision })
            .eq("revision", data.revision)
        : api!.from("plans").insert({ board, revision })
    )
      .select("revision")
      .single();
    if (result.error || !result.data)
      throw Error("Could not save. Reload the latest version before retrying.");
    seen = { id: user, revision };
    say("Saved privately · revision " + revision);
  }
  return (
    <>
      <p>
        One private snapshot per account. Saving includes your practice answers.
        Only use sample data in this simulator.
      </p>
      {user ? (
        <fieldset disabled={busy} className="stack">
          <Btn className="primary" onClick={() => run(() => store(false))}>
            Save current plan
          </Btn>
          <Btn className="secondary" onClick={() => run(() => store(true))}>
            Load saved plan
          </Btn>
          <Btn
            className="secondary"
            onClick={() =>
              run(async () => {
                const r = await api.auth.signOut();
                if (r.error) throw Error(r.error.message);
                seen = undefined;
                location.reload();
              })
            }
          >
            Sign out and clear screen
          </Btn>
        </fieldset>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget),
              email = String(d.get("email")),
              password = String(d.get("password"));
            void run(async () => {
              const r = create
                ? await api.auth.signUp.email({
                    email,
                    password,
                    name: "Planner",
                    callbackURL: location.origin,
                  })
                : await api.auth.signIn.email({ email, password });
              if (r.error) throw Error(r.error.message);
              if (!r.data?.session)
                say("Check your email to finish signing up.");
              await session();
            });
          }}
        >
          <TextInput
            label="Email"
            withAsterisk={false}
            type="email"
            name="email"
            required
          />
          <PasswordInput
            label="Password"
            withAsterisk={false}
            name="password"
            required
            minLength={8}
          />
          <div className="flex">
            <Btn
              className="secondary"
              type="button"
              onClick={() => toggle(!create)}
            >
              {create ? "Back to sign in" : "Create account"}
            </Btn>
            <Btn disabled={busy} className="primary">
              {create ? "Sign up" : "Sign in"}
            </Btn>
          </div>
        </form>
      )}
      <p role="status">{busy ? "Connecting…" : msg}</p>
    </>
  );
}
