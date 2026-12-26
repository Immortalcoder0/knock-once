import { useEffect } from "react";
import { Logo } from "../components/Logo";
import { Workspace } from "../workspace/Workspace";
import { api } from "./backend";
import { Gateway } from "./Gateway";
import { useTeams } from "./useTeams";

export default function TeamApp({ route }: { route: string[] }) {
  const [, section, page] = route;
  const session = useTeams(section);
  const { account, selected } = session;
  const open = !!account && !!selected;
  useEffect(() => {
    if (!open) document.title = "Knock Once";
  }, [open]);

  if (!api)
    return (
      <div className="center">
        <Logo />
        <p>Connect the Amplify backend to use a team account.</p>
        <a href="#/demo/overview">Open demo</a>
      </div>
    );
  if (!session.ready)
    return (
      <div className="center">
        <Logo />
        Opening your workspace…
      </div>
    );
  if (account && selected)
    return (
      <Workspace
        key={selected.id}
        team={selected}
        uid={account.id}
        account={account}
        page={page}
        change={session.change}
        signout={session.signOut}
        offset={session.offset}
        connection={session.offline}
        paused={session.paused}
      />
    );
  return <Gateway session={session} section={section} code={page} />;
}
