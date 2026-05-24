import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function PrivacyPage() {
  return (
    <main className="legal-page">

      <Navbar />

      <section className="legal-container">

        <h1 className="legal-title">
          Privacy Policy
        </h1>

        <p className="legal-updated">
          Last updated: May 15, 2026
        </p>

        <div className="legal-content">

          <div>
            <p>
              Welcome to NeuraOne ("we," "our," or "us").
              We are committed to protecting your privacy
              and ensuring transparency in how your data
              is collected, used, and stored.
              This Privacy Policy explains how we handle
              your information when you use our platform.
            </p>
          </div>

          <div>
            <h2>1. Information We Collect</h2>

            <p>
              We collect the following types of information:
            </p>

            <h3>a. Account Information</h3>

            <ul>
              <li>• Name</li>
              <li>• Email address</li>
              <li>•  Password (securely hashed)</li>
            </ul>

            <h3>b. User Content (Core Data)</h3>

            <ul>
              <li>• Memories (titles, descriptions, notes, etc.)</li>
              <li>• Uploaded documents and files</li>
              <li>• Workspace data and folders</li>
              <li>• Inputs you provide to the AI (prompts)</li>
              <li>• AI-generated outputs</li>
            </ul>

            <h3>c. AI Processing Data</h3>

            <ul>
              <li>• Content processed by AI models to generate responses</li>
              <li>• Embeddings and vector representations (for search and retrieval)</li>
              <li>• Context used to improve relevance of results within your workspace</li>
            </ul>

            <h3>d. Usage & Technical Data</h3>

            <ul>
              <li>• Device type, browser, IP address</li>
              <li>• Log data and usage analytics</li>
              <li>• Interaction data (features used, actions taken)</li>
            </ul>

            <h3>e. Cookies</h3>

            <p>
              We may use cookies or similar technologies
              to enhance your experience and improve
              platform performance.
            </p>
          </div>

          <div>
            <h2>2. How We Use Your Information</h2>

            <p>
              We use your information to:
            </p>

            <ul>
              <li>• Provide, operate, and maintain NeuraOne</li>
              <li>• Store and retrieve your knowledge and documents</li>
              <li>• Generate AI-powered insights, summaries, and workflows</li>
              <li>• Improve personalization and user experience</li>
              <li>• Communicate updates, changes, or important notices</li>
              <li>• Ensure platform security and prevent misuse</li>
            </ul>
          </div>

          <div>
            <h2>3. AI Processing and Data Usage</h2>

            <p>
              NeuraOne uses artificial intelligence to process
              your data and generate outputs tailored to your workspace.
            </p>

            <ul>
              <li>• Your content may be sent to third-party AI providers to generate responses</li>
              <li>• This processing is necessary for core functionality (e.g., insights, summaries, automation)</li>
              <li>• We do not use your data to train public AI models</li>
              <li>• AI outputs may not always be accurate and should be reviewed before making decisions</li>
            </ul>
          </div>

          <div>
            <h2>4. Data Ownership</h2>

            <p>
              You retain full ownership of all content
              you create, upload, or store in NeuraOne.
            </p>

            <p>
              We do not claim ownership of your data.
              Your content remains yours at all times.
            </p>
          </div>

          <div>
            <h2>5. How We Share Information</h2>

            <p>
              We do not sell your personal data.
            </p>

            <p>
              We may share information with:
            </p>

            <ul>
              <li>• AI service providers (for generating responses)</li>
              <li>• Infrastructure providers (hosting, databases, storage)</li>
              <li>• Analytics services (to improve product performance)</li>
              <li>• Legal authorities, if required by law</li>
            </ul>

            <p>
              All third-party services are used strictly
              to operate and improve the platform.
            </p>
          </div>

          <div>
            <h2>6. Data Storage and Security</h2>

            <p>
              We implement industry-standard security
              measures to protect your data, including:
            </p>

            <ul>
              <li>• Encrypted data transmission (HTTPS)</li>
              <li>• Secure storage systems</li>
              <li>• Access controls and authentication</li>
            </ul>

            <p>
              While we strive to protect your data,
              no system can be completely secure.
            </p>
          </div>

          <div>
            <h2>7. Data Retention</h2>

            <p>
              We retain your data:
            </p>

            <ul>
              <li>• As long as your account is active</li>
              <li>• Until you delete your content or account</li>
            </ul>

            <p>
              Upon deletion, your data will be removed
              within a reasonable period unless required
              by law to retain it.
            </p>
          </div>

          <div>
            <h2>8. Your Rights</h2>

            <p>
              You have the right to:
            </p>

            <ul>
              <li>• Access your data</li>
              <li>• Update or correct your information</li>
              <li>• Delete your data</li>
              <li>• Opt out of non-essential communications</li>
            </ul>

            <p>
              You can manage most of your data
              directly within the platform.
            </p>
          </div>

          <div>
            <h2>9. Third-Party Services</h2>

            <p>
              NeuraOne may integrate with third-party services, including:
            </p>

            <ul>
              <li>• AI providers (for processing and generating responses)</li>
              <li>• Cloud infrastructure providers</li>
              <li>• Payment processors (if applicable in future)</li>
            </ul>

            <p>
              These services operate under their own privacy policies.
            </p>
          </div>

          <div>
            <h2>10. Children's Privacy</h2>

            <p>
              NeuraOne is not intended for use
              by individuals under the age of 13.
              We do not knowingly collect data from children.
            </p>
          </div>

          <div>
            <h2>11. Changes to This Policy</h2>

            <p>
              We may update this Privacy Policy from time to time.
            </p>

            <p>
              We will notify users of significant changes
              by updating the "Last updated" date on this page.
            </p>
          </div>

          <div>
            <h2>12. Contact Us</h2>

            <p>
              If you have any questions about this Privacy Policy,
              please contact us at:
            </p>

            <p>
              <strong>NeuraOne</strong>
              <br />
              Email: neuraone.app@gmail.com
            </p>
          </div>

          <div>
            <h2>13. Workspace Privacy</h2>

            <p>
              Your workspace is private and isolated.
            </p>

            <p>
              Your data is not accessible to other users
              unless you explicitly share it.
            </p>
          </div>

          <div>
            <h2>14. Responsible AI Use</h2>

            <p>
              NeuraOne is designed to assist decision-making,
              not replace it.
            </p>

            <p>
              AI-generated outputs may contain errors
              or inaccuracies and should be independently verified.
            </p>
          </div>

        </div>

      </section>

      <Footer />

    </main>
  );
}