import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms that apply when you use Trip Calculator.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="2 December 2026">
      <p>
        By creating an account or using Trip Calculator, you agree to these
        terms. If you do not agree, please do not use the app.
      </p>

      <h2>The service</h2>
      <p>
        Trip Calculator records ride-sharing trips and calculates distance,
        expenses, and profit in Bangladeshi Taka based on the values you enter.
        The app is a record-keeping and estimation tool.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must provide a valid email address and keep your password secure.</li>
        <li>You are responsible for activity performed through your account.</li>
        <li>Do not share your account with others or attempt to access another user&apos;s data.</li>
        <li>Notify the site operator promptly if you suspect unauthorized access.</li>
      </ul>

      <h2>Acceptable use</h2>
      <ul>
        <li>Use the app only for lawful purposes.</li>
        <li>Do not attempt to disrupt, reverse engineer, or abuse the service.</li>
        <li>Do not submit false, harmful, or infringing content.</li>
      </ul>

      <h2>Accuracy of calculations</h2>
      <p>
        All totals are based on the distance, fare, and expense rate you enter.
        Calculations are estimates only and are not financial, tax, or legal
        advice. Always keep your own records and verify figures before relying on
        them.
      </p>

      <h2>Availability</h2>
      <p>
        The app depends on third-party infrastructure and internet access. We aim
        for high availability but do not guarantee uninterrupted or error-free
        service, and features may change over time.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, the site operator is not liable
        for indirect, incidental, or consequential losses arising from your use
        of the app, including lost profits or lost data. Keep backups of
        important records using the CSV export feature.
      </p>

      <h2>Termination</h2>
      <p>
        You may stop using the app at any time. We may suspend or terminate
        access for violations of these terms or to protect the service and its
        users.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms as the app evolves. Continued use after an
        update means you accept the revised terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms can be sent to the site operator.
      </p>
    </LegalPage>
  );
}
