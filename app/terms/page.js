import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function TermsPage() {
  return (
    <main className="legal-page">

      <Navbar />

      <section className="legal-container">

        <h1 className="legal-title">
          Terms of Service
        </h1>

        <p className="legal-updated">
          Last updated: May 15, 2026
        </p>

        <div className="legal-content">

          <div>
            <p>
              Welcome to NeuraOne ("we," "our," or "us").
              These Terms of Service ("Terms")
              govern your access to and use
              of the NeuraOne platform.
            </p>

            <p>
              By using NeuraOne, you agree to these Terms.
              If you do not agree, you must not use the service.
            </p>
          </div>

          <div>
            <h2>1. Use of the Service</h2>

            <p>
              NeuraOne provides an AI-powered workspace
              that allows users to store knowledge,
              process information, and generate insights
              and workflows.
            </p>

            <p>
              You agree to use the service only for lawful purposes
              and in accordance with these Terms.
            </p>
          </div>

          <div>
            <h2>2. Account Responsibilities</h2>

            <p>
              To use certain features, you must create an account.
            </p>

            <p>
              You agree to:
            </p>

            <ul>
              <li>• Provide accurate and complete information</li>
              <li>• Keep your login credentials secure</li>
              <li>• Be responsible for all activity under your account</li>
            </ul>

            <p>
              <strong>
                We are not liable for any loss resulting
                from unauthorized use of your account.
              </strong>
            </p>
          </div>

          <div>
            <h2>3. User Content</h2>

            <p>
              You retain ownership of all content
              you create, upload, or store in NeuraOne.
            </p>

            <p>
              By using the service, you grant us a limited,
              non-exclusive license to process your content
              solely to operate and improve the platform.
            </p>

            <p>
              You are responsible for ensuring that your content
              does not violate any laws or third-party rights.
            </p>
          </div>

          <div>
            <h2>4. Acceptable Use</h2>

            <p>
              You agree not to:
            </p>

            <ul>
              <li>• Use the platform for illegal or harmful activities</li>
              <li>• Upload or process unlawful, abusive, or infringing content</li>
              <li>• Attempt to reverse engineer, disrupt, or exploit the system</li>
              <li>• Use the service to generate harmful or misleading AI outputs</li>
            </ul>

            <p>
              <strong>
                We reserve the right to suspend or terminate accounts
                that violate these rules.
              </strong>
            </p>
          </div>

          <div>
            <h2>5. AI-Generated Content Disclaimer</h2>

            <p>
              NeuraOne uses artificial intelligence to generate outputs.
            </p>

            <ul>
              <li>• AI-generated content may be inaccurate or incomplete</li>
              <li>• You are responsible for reviewing and validating outputs</li>
              <li>• We are not liable for decisions made based on AI-generated results</li>
            </ul>
          </div>

          <div>
            <h2>6. Third-Party Services</h2>

            <p>
              NeuraOne may rely on third-party services
              (such as AI providers, hosting, or infrastructure).
            </p>

            <p>
              We are not responsible for the performance or policies
              of these third-party services.
            </p>
          </div>

          <div>
            <h2>7. Service Availability</h2>

            <p>
              We aim to provide reliable access to NeuraOne,
              but we do not guarantee uninterrupted or error-free service.
            </p>

            <p>
              We may modify, suspend, or discontinue features
              at any time without notice.
            </p>
          </div>

          <div>
            <h2>8. Termination</h2>

            <p>
              We may suspend or terminate your access if:
            </p>

            <ul>
              <li>• You violate these Terms</li>
              <li>• Your use poses a risk to the platform or other users</li>
            </ul>

            <p>
              <strong>
                You may stop using the service at any time.
              </strong>
            </p>
          </div>

          <div>
            <h2>9. Limitation of Liability</h2>

            <p>
              To the maximum extent permitted by law:
            </p>

            <p>
              NeuraOne shall not be liable for:
            </p>

            <ul>
              <li>• Indirect, incidental, or consequential damages</li>
              <li>• Loss of data, profits, or business opportunities</li>
              <li>• Errors or inaccuracies in AI-generated outputs</li>
            </ul>

            <p>
              Your use of the service is at your own risk.
            </p>
          </div>

          <div>
            <h2>10. Disclaimer of Warranties</h2>

            <p>
              NeuraOne is provided “as is” and “as available.”
            </p>

            <p>
              We make no warranties regarding:
            </p>

            <ul>
              <li>• Accuracy of outputs</li>
              <li>• Reliability of the service</li>
              <li>• Fitness for a particular purpose</li>
            </ul>
          </div>

          <div>
            <h2>11. Changes to These Terms</h2>

            <p>
              We may update these Terms from time to time.
            </p>

            <p>
              We will notify users of significant changes
              by updating the “Last updated” date.
            </p>
          </div>

          <div>
            <h2>12. Governing Law</h2>

            <p>
              These Terms shall be governed by and interpreted
              in accordance with applicable laws.
            </p>
          </div>

          <div>
            <h2>13. Contact Us</h2>

            <p>
              If you have any questions about these Terms,
              please contact us at:
            </p>

            <p>
              <strong>NeuraOne</strong>
              <br />
              Email: neuraone.app@gmail.com
            </p>
          </div>

        </div>

      </section>

      <Footer />

    </main>
  );
}