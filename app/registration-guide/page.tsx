import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How registration works | Aramyaw BallClub",
  description: "How to register a team or join one in an Aramyaw league.",
};

export default function RegistrationGuidePage() {
  return (
    <main className="flex-1 bg-[#fbf7f1] px-4 py-6 text-[#241814] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="rounded-2xl bg-linear-to-br from-[#241814] to-[#552819] p-5 text-[#fff8ef] sm:p-8">
          <h1 className="text-3xl leading-tight sm:text-5xl">How registration works</h1>
          <nav aria-label="Registration guide sections" className="mt-4 flex flex-wrap gap-2">
            <Link href="#team-managers" className="inline-flex min-h-11 items-center rounded-lg border border-[#b88d76] px-3 font-semibold underline underline-offset-4">
              Team Managers
            </Link>
            <Link href="#players" className="inline-flex min-h-11 items-center rounded-lg border border-[#b88d76] px-3 font-semibold underline underline-offset-4">
              Players
            </Link>
          </nav>
        </header>

        <section id="team-managers" aria-labelledby="team-managers-heading" className="scroll-mt-4 rounded-2xl border border-[#ead8ca] bg-[#fffdf9] p-5 sm:p-8">
          <h2 id="team-managers-heading" className="text-2xl leading-tight sm:text-3xl">Team Managers</h2>
          <ol role="list" className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed">
            <li>
              In your manager dashboard, select <strong>Join a League</strong>. Choose an open league and a division, fill in your team details, then select <strong>Submit team registration</strong>.
            </li>
            <li>
              Check <strong>My teams</strong> for the registration status. While it says <strong>Pending</strong>, an admin still needs to review it. Once an admin approves it, players can find your team in <strong>Find a Team</strong>.
            </li>
            <li>
              Select <strong>Manage team</strong> and open <strong>Join requests</strong>. Select <strong>Approve</strong> for each player you want to add.
            </li>
          </ol>
        </section>

        <section id="players" aria-labelledby="players-heading" className="scroll-mt-4 rounded-2xl border border-[#ead8ca] bg-[#fffdf9] p-5 sm:p-8">
          <h2 id="players-heading" className="text-2xl leading-tight sm:text-3xl">Players</h2>
          <ol role="list" className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed">
            <li>
              Complete your <strong>Player profile</strong>, including your birthdate, and select <strong>Save profile</strong>.
            </li>
            <li>
              In <strong>Find a Team</strong>, use <strong>Season</strong> to choose your league. Find your team and select <strong>Request to join</strong>. If your team is missing, check with your manager.
            </li>
            <li>
              Wait for your manager to approve the request. Once they do, your team appears in your player dashboard. Refresh the dashboard to see the update.
            </li>
            <li>
              If there is a fee, follow the <strong>Registration payment</strong> instructions on your team card. After paying with GCash or Maya, enter your reference number, payment date, and payment time, then select <strong>Submit payment</strong>. For cash, pay the organizer in person, then enter the date and time and select <strong>Report cash payment</strong>. An admin confirms your payment.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
