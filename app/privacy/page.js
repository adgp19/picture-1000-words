export const metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy | A Picture Is Worth 1000 Words",
};

export default function LegalPage() {
  return (
    <section className="legal-page">
      <h1>Privacy Policy</h1>
<p className="updated">Last updated: December 14, 2026</p>

<p>This policy explains what information <strong>A Picture Is Worth 1000 Words</strong> (“the site”, “we”) collects when you visit <a href="https://www.pictureonethousandwords.com">pictureonethousandwords.com</a> or create an account, how we use it, and the choices you have. The site is run by an individual, who can be reached at <a href="mailto:support@pictureonethousandwords.com">support@pictureonethousandwords.com</a>.</p>

<h2>1. What you can do without an account</h2>
<p>You can read every story without signing in. We do not run advertising.</p>
<p>We use <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a> to understand traffic to public pages, including which stories people visit. Vercel provides aggregate statistics such as page views, referring sites, approximate location and device type without using analytics cookies. We exclude the profile, writer, admin and sign-in pages and do not send account details, drafts, comments or search terms as analytics events.</p>

<h2>2. Information we collect if you create an account</h2>
<ul>
<li><strong>Sign-in information.</strong> If you sign in with Google, we receive your Google account email address. Google also shares your name and profile picture with our sign-in provider, but we do not display or use them. Google sign-in is currently the available account sign-in method.</li>
<li><strong>Display name.</strong> New accounts receive a unique neutral Reader name. You can change it to another available name. Display names are unique regardless of capitalization. This is the only name shown to other readers.</li>
<li><strong>Your activity.</strong> The stories you like, the ratings you give, the comments you write, and any comment reports you submit. We also keep moderation records and short-lived comment rate-limit records to help prevent abuse.</li>
</ul>

<h2>3. What is public and what is private</h2>
<ul>
<li><strong>Public:</strong> your display name, the text of your comments, and when you posted them. Public database responses also include account and comment identifiers, profile creation dates, story identifiers and reply relationships. These identifiers can link comments to a profile. Overall totals for each story (number of likes, average rating, number of ratings and comments) are also public.</li>
<li><strong>Private:</strong> your email address, your likes, and your individual ratings. Other readers cannot see them. The site operator can access stored account information, including email addresses, through the database dashboard in order to run the site, moderate comments, and respond to requests.</li>
</ul>

<h2>4. How we use information</h2>
<p>We use your information to create and secure your account, show your likes, ratings and comments, calculate story totals, moderate content, respond to your messages, and keep the site working. We do not sell your information, and we do not use it for advertising.</p>

<h2>5. Services that help us run the site</h2>
<ul>
<li><strong>Supabase</strong> provides our database and sign-in system, where account information, likes, ratings, comments, reports and moderation records are stored.</li>
<li><strong>Google</strong> provides Sign in with Google, the Google Translate tool used by the “Read in” menu, and Google Fonts for the site’s typefaces. When your browser loads these, Google may receive your IP address and basic browser information, as described in Google’s privacy policy.</li>
<li><strong>Vercel</strong> hosts the site. Vercel may process IP addresses, request information and ordinary server logs to deliver and secure the site.</li>
<li><strong>Cloudflare</strong> provides our domain name service and forwards email sent to our support address.</li>
</ul>

<h2>6. Cookies and browser storage</h2>
<p>The site uses cookies and local storage to remember your language preference, maintain your sign-in session and temporarily remember your return path during sign-in. Third-party services may use their own cookies or storage subject to their policies. We do not use advertising or tracking cookies ourselves.</p>

<h2>7. Google user data</h2>
<p>When you sign in with Google, the site asks only for your basic profile information and email address, and uses it only to sign you in and create your account. We do not share it with anyone else except the service providers listed above that operate the sign-in system. The site’s use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

<h2>8. How long we keep information, and deleting your account</h2>
<p>We keep your account information until you ask us to delete it. To delete your account, use Delete account on your profile when available, or email <a href="mailto:support@pictureonethousandwords.com">support@pictureonethousandwords.com</a> from the address on your account. Deleting an account from the active database also removes its profile, likes, ratings, comments and submitted reports. Deleting a parent comment can also remove replies and associated reports. Self-service deletion also removes administrator memberships, rate-limit records and moderation records authored by the deleted account. Other moderation records, service security logs and previously created backups may remain until their applicable retention periods end. Deleting your site account does not delete your Google account. Comment rate-limit records are scheduled for cleanup after 24 hours. You can also ask us to correct or provide a copy of the information we hold about you.</p>

<h2>9. Children</h2>
<p>The site is not directed to children under 13, and we do not knowingly collect information from them. If you believe a child has created an account, please contact us and we will delete it.</p>

<h2>10. Changes to this policy</h2>
<p>If we change this policy, we will post the new version here and update the date at the top.</p>

<h2>11. Contact</h2>
<p>Questions or requests about your information: <a href="mailto:support@pictureonethousandwords.com">support@pictureonethousandwords.com</a>.</p>
    </section>
  );
}
