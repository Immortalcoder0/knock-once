import {
  ArrowUpRight,
  ChevronDown,
  Cloud,
  LogOut,
  Settings,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { NavLink, Row } from "../ui";
import { Face } from "./blocks";
import { useWorkspace } from "./context";
import { nav } from "./nav";

export function Sidebar() {
  const {
    team,
    uid,
    demo,
    owner,
    view,
    base,
    assigned,
    nameOf,
    signout,
    openPanel,
    setMenuOpen,
  } = useWorkspace();
  const role = demo ? "Demo workspace" : owner ? "Workspace owner" : "Member";
  const who = (
    <>
      <Face name={nameOf(uid)} />
      <span>
        {nameOf(uid)}
        <small>{role}</small>
      </span>
    </>
  );
  return (
    <aside>
      <Logo />
      <a className="company" href={demo ? "#/app/signup" : "#/app"}>
        <span>{team.name[0]}</span>
        <b>{team.name}</b>
        {demo ? <ArrowUpRight /> : <ChevronDown />}
      </a>
      <label>Workspace</label>
      {nav.map(([key, label, Icon]) => (
        <NavLink
          key={key}
          href={base + key}
          onClick={() => setMenuOpen(false)}
          active={view === key}
          aria-current={view === key ? "page" : undefined}
          label={label}
          leftSection={<Icon />}
          rightSection={
            key === "reviews" &&
            assigned.length > 0 && <small>{assigned.length}</small>
          }
        />
      ))}
      <div className="spacer" />
      {demo ? (
        <>
          <Row onClick={() => openPanel("snapshot")}>
            <Cloud />
            Private saves
          </Row>
          <a className="launch" href="#/app/signup">
            <ArrowUpRight />
            Create workspace
          </a>
        </>
      ) : (
        <>
          <a href="#/demo/overview">
            <ArrowUpRight />
            Explore demo
          </a>
          <Row onClick={signout}>
            <LogOut />
            Sign out
          </Row>
        </>
      )}
      {demo ? (
        <div className="profile">{who}</div>
      ) : (
        <Row
          className="profile"
          aria-label="Your account"
          onClick={() => {
            setMenuOpen(false);
            openPanel("account");
          }}
        >
          {who}
          <Settings />
        </Row>
      )}
    </aside>
  );
}
