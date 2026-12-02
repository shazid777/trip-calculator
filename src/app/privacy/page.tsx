import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Trip Calculator stores and protects your account and trip data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="2 December 2026">
      <p>
        Trip Calculator helps ride-sharing drivers record trips, expenses, and
        profit. This policy explains what data the app stores, why it is stored,
        and the choices you have.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your email address and the
          authentication data managed by our authentication provider. Passwords
          are hashed and are never visible to the app.
        </li>
        <li>
          <strong>Trip records:</strong> trip date, travel distance, fare,
          expense-rate snapshot, and timestamps you create or edit.
        </li>
        <li>
          <strong>Local preferences:</strong> your selected expense rate is kept
          in your browser&apos;s local storage so the dashboard remembers it.
        </li>
        <li>
          <strong>Session cookies:</strong> secure cookies keep you signed in and
          are required for the app to work.
        </li>
      </ul>

      <h2>How we use your data</h2>
      <p>
        Your data is used only to run the app: authenticating you, saving your
        trips, calculating daily and monthly totals, and syncing your records
        across devices where you sign in.
      </p>

      <h2>Storage and security</h2>
      <p>
        Trip records and account data are stored with Supabase, our database and
        authentication provider. Data is transmitted over HTTPS. Database Row
        Level Security ensures each account can only read and change its own
        trip records.
      </p>

      <h2>Sharing</h2>
      <p>
        We do not sell your personal data. Data is processed by our hosting and
        infrastructure providers only so the app can operate. We may disclose
        data if required by law.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        Trip records are kept until you delete them from the dashboard. You can
        delete individual trips at any time. To request deletion of your account
        and all associated data, contact the site operator.
      </p>

      <h2>Children</h2>
      <p>
        Trip Calculator is intended for working adults and is not directed to
        children under 13.
      </p>

      <h2>Changes</h2>
      <p>
        We may update this policy as the app changes. Material updates will be
        reflected by the &quot;last updated&quot; date above.
      </p>

      <h2>Contact</h2>
      <p>
        For privacy questions or account deletion requests, contact the site
        operator.
      </p>
    </LegalPage>
  );
}
