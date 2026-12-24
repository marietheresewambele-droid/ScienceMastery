import type { Metadata } from "next";
import { LegalPage, LegalSection, LegalTable, legalLinkClass } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Cookies and browser storage | BrainSoma", description: "What BrainSoma saves in your browser and why." };

const UNTIL_SIGN_OUT = "Until you sign out or clear your browser";

export default function CookiesPage() {
  return <LegalPage title="Cookies and browser storage" intro="Websites can save small pieces of information in your browser. BrainSoma uses this to keep you signed in and remember your revision. We don’t use advertising or analytics cookies, so we don’t show a cookie banner.">
    <LegalSection title="What is saved">
      <LegalTable caption="What BrainSoma saves in your browser" columns={["What is saved", "What it does", "How long it lasts"]} rows={[
        ["Sign-in token", "Keeps you signed in", UNTIL_SIGN_OUT],
        ["Revision progress, reviews and bookmarks", "Remembers what you have practised and what is due", UNTIL_SIGN_OUT],
        ["Courses, avatar, daily goal and exam dates", "Remembers your choices", UNTIL_SIGN_OUT],
        ["Unfinished sessions and Challenge Me results", "Lets you carry on and see your best score", UNTIL_SIGN_OUT],
        [<>Security cookie from Supabase’s network (<code>__cf_bm</code>)</>, "Helps block automated attacks", "30 minutes"],
      ]} />
      <p>If you use Google sign-in, Google may set its own cookies. <a className={legalLinkClass} href="https://policies.google.com/privacy">Google’s privacy policy</a> explains them.</p>
    </LegalSection>
    <LegalSection title="Sharing a computer?">
      <p>Sign out when you finish. If you practise without an account, clear the browser’s site data, or the next person will see your progress.</p>
    </LegalSection>
    <LegalSection title="Deleting it yourself">
      <p>You can delete everything saved by BrainSoma in your browser settings. You will be signed out, and any progress not saved to an account will be lost.</p>
    </LegalSection>
  </LegalPage>;
}
