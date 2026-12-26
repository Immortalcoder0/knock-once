import { ArrowLeft } from "lucide-react";
import { Logo } from "../components/Logo";

const issues = "https://github.com/Immortalcoder0/knock-once/issues";

export function Privacy() {
  return (
    <div className="document">
      <Logo />
      <main>
        <a href="#/">
          <ArrowLeft /> Home
        </a>
        <h1>Privacy</h1>
        <p>
          Knock Once is an independent project. This page describes what the app
          stores and who can see it.
        </p>
        <h2>What is stored</h2>
        <ul>
          <li>
            Your name, email address and a protected form of your password, so
            you can sign in.
          </li>
          <li>
            The questions, answers and time windows you add to a workspace.
          </li>
          <li>Demo plans you choose to save to your account.</li>
        </ul>
        <p>
          The demo runs in your browser and sends nothing until you save a plan.
          Knock Once has no advertising or analytics trackers. This browser
          keeps your sign-in and your reminder choice.
        </p>
        <h2>Who can see it</h2>
        <p>
          Every member of a workspace can see its members’ names and all of its
          questions, answers and windows. Email addresses are not shown to other
          members. Saved demo plans are visible only to you. The person running
          this site can access the database, which is hosted on Amazon Web
          Services in the United States.
        </p>
        <p>Don’t enter passwords, health details or other sensitive data.</p>
        <h2>Leaving and deleting</h2>
        <p>
          An owner can delete a workspace and everything in it from Team,
          Workspace settings. A member can leave from the same page; questions
          and answers they wrote stay with the team. Deleted data can remain in
          backups for a short time.
        </p>
        <p>
          Accounts can’t be deleted from the app yet. To ask for that, open a{" "}
          <a href={issues}>GitHub issue</a>. Issues are public, so leave out
          your email address.
        </p>
      </main>
    </div>
  );
}
