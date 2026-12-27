import type { Metadata } from "next";
import { ContactEmail, LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { MINIMUM_AGE, OPERATOR } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of use | BrainSoma", description: "The rules for using BrainSoma." };

export default function TermsPage() {
  return <LegalPage title="Terms of use" intro={<>These are the rules for using BrainSoma. If you are under 18, please read them with a parent or carer. BrainSoma is run by {OPERATOR}.</>}>
    <LegalSection title="Using BrainSoma">
      <LegalList items={[
        "BrainSoma is free. We will never ask you for payment details.",
        `You must be ${MINIMUM_AGE} or over to make an account. If you are under 13, ask a parent or carer first.`,
        "Use your own email address, keep your password secret and tell us if you think someone else has used your account.",
      ]} />
    </LegalSection>
    <LegalSection title="Please don’t">
      <LegalList items={[
        "try to break into the site, other people’s accounts or our database",
        "use software to copy questions in bulk",
        "republish or sell our questions, answers or diagrams",
      ]} />
      <p>You can use the site for your own revision. Teachers can show it in lessons.</p>
    </LegalSection>
    <LegalSection title="What we can and can’t promise">
      <p>We work to keep questions and answers accurate, but mistakes happen. Check anything important with your teacher or the official specification. We can’t promise a particular grade, and progress scores on BrainSoma are not predicted grades.</p>
      <p>We may change, pause or close the site. If we plan to close it, we will try to give account holders notice.</p>
    </LegalSection>
    <LegalSection title="Our content">
      <p>The BrainSoma name belongs to us, and so do the questions, answers and diagrams we have written ourselves. Some questions are taken from or based on AQA past papers, and AQA owns the copyright in that material. If you think we have used your work without permission, email <ContactEmail /> and we will look into it quickly.</p>
    </LegalSection>
    <LegalSection title="BrainSoma and exam boards">
      <p>BrainSoma is an independent revision site. It is not affiliated with, endorsed by or approved by AQA, Pearson Edexcel or any other exam board. We use exam board names only to show which GCSE courses our questions are written for.</p>
    </LegalSection>
    <LegalSection title="Closing your account">
      <p>You can stop using BrainSoma at any time and ask us to delete your account at <ContactEmail />. We may suspend an account that breaks these rules. We will explain why, unless the law or someone’s safety prevents it.</p>
    </LegalSection>
    <LegalSection title="Our responsibility to you">
      <p>Nothing here limits our responsibility where the law doesn’t allow it, including for death or injury caused by our negligence, or for fraud. It also doesn’t affect your legal rights as a consumer. Otherwise, because BrainSoma is free, we are not responsible for losses we could not reasonably have expected.</p>
    </LegalSection>
    <LegalSection title="Changes and the law">
      <p>If we make an important change to these terms, we will tell account holders first. The law of England and Wales applies. If you live in Scotland or Northern Ireland, you can also use your local courts.</p>
    </LegalSection>
  </LegalPage>;
}
