import type { Metadata } from "next";
import { ContactEmail, LegalList, LegalPage, LegalSection, LegalTable, legalLinkClass } from "@/components/legal/LegalPage";
import { MINIMUM_AGE, OPERATOR } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy notice | BrainSoma", description: "What BrainSoma knows about you, why, and what you can ask us to do." };

export default function PrivacyPage() {
  return <LegalPage title="Privacy notice" intro="BrainSoma is a free GCSE science revision website. This page explains what we know about you, why we keep it and what you can ask us to do. If anything is unclear, ask a parent, carer or teacher to read it with you, or email us.">
    <LegalSection title="The short version">
      <LegalList items={[
        "We keep your first name, email address and revision progress so your account works.",
        "We don’t sell your information, show adverts or use advertising trackers.",
        "You can ask us to show you, correct or delete your information at any time.",
        "You can practise without an account. Your progress then stays in your own browser.",
      ]} />
    </LegalSection>

    <LegalSection title="Who we are">
      <p>BrainSoma is run by {OPERATOR}, who is responsible for your information. Email <ContactEmail />.</p>
    </LegalSection>

    <LegalSection title="What we collect">
      <LegalTable caption="Information BrainSoma collects" columns={["What", "Details"]} rows={[
        ["Your account", "First name, email address and password. Your password is stored in scrambled form, so we can’t read it."],
        ["Google sign-in, if you use it", "Google sends us your name, email address and a link to your Google profile picture. We never see your Google password."],
        ["Your revision", "Which questions you practise, how you rate yourself, whether you used hints or looked at the answer, how long you took and when."],
        ["Your choices", "Your courses and tier, bookmarks, daily goal, avatar, and any exam names and dates you add."],
        ["Technical information", "Your IP address (a number that identifies your internet connection), your browser type and when you signed in."],
      ]} />
      <p>Answers you type in Challenge Me are not saved or sent to us. Please don’t put private information in your exam names.</p>
    </LegalSection>

    <LegalSection title="Why we use it">
      <LegalList items={[
        <><strong>To run your account:</strong> signing you in, saving your progress and emailing you about your account, such as a password reset.</>,
        <><strong>To help you revise:</strong> choosing which questions come back and when. This is based on your ratings and past attempts, and it only affects your revision.</>,
        <><strong>To improve BrainSoma:</strong> looking at totals, such as which questions many students find hard.</>,
        <><strong>To keep the site safe:</strong> finding and fixing faults and misuse.</>,
      ]} />
      <p>The law says we need a reason to use your information. Ours is called “legitimate interests”. It means we need the information to give you a useful, safe revision site, and we have weighed that against your rights. You can object, as explained below.</p>
    </LegalSection>

    <LegalSection title="Who else handles it">
      <LegalList items={[
        <><strong>Supabase</strong> stores accounts and progress in London, UK.</>,
        <><strong>Vercel</strong> runs the website and handles technical information, including in the United States.</>,
        <><strong>Google</strong> handles Google sign-in, if you use it. When you open our sign-in or sign-up page, your browser may contact Google to load its button, so Google can receive your IP address.</>,
      ]} />
      <p>Only the person who runs BrainSoma can open student records, and only when needed to run or fix the site. We may also share information if the law requires it, or to protect someone from serious harm.</p>
      <p>Some of these companies can handle information outside the UK. When they do, we rely on contracts approved under UK law to protect it.</p>
    </LegalSection>

    <LegalSection title="How long we keep it">
      <p>We keep your information while your account is open, so your progress is there when you come back. We don’t delete unused accounts automatically. Once a year, we check whether we still need the information we hold and delete anything we don’t.</p>
      <p>If you ask us to delete your account, we delete it and your saved progress within one month. Any backup copies disappear within 30 days after that.</p>
    </LegalSection>

    <LegalSection title="Your rights">
      <p>You can ask us to:</p>
      <LegalList items={[
        "show you the information we hold about you, or give you a copy to take elsewhere",
        "correct anything that is wrong",
        "delete your information",
        "stop or limit how we use it",
      ]} />
      <p>Email <ContactEmail /> from the address on your account. It is free, and we will answer within one month. A parent or carer can also contact us for you. We may need to check who is asking.</p>
    </LegalSection>

    <LegalSection title="If you are under 13">
      <p>Please read this page with a parent or carer before you make an account. They can email us with questions, or ask us to delete your account.</p>
      <p>BrainSoma accounts are for people aged {MINIMUM_AGE} and over. If you think a younger child has made one, email us and we will delete it.</p>
    </LegalSection>

    <LegalSection title="If you are unhappy">
      <p>Tell us first at <ContactEmail />, with “Data complaint” in the subject line. We will confirm we have received it within 30 days, look into it and tell you the outcome.</p>
      <p>You can also complain to the UK’s data protection regulator, the Information Commission (still known as the ICO), at <a className={legalLinkClass} href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a>.</p>
    </LegalSection>

    <LegalSection title="Changes">
      <p>If we change this page, we will update the date at the top. If the change is important, we will tell account holders before it happens.</p>
    </LegalSection>
  </LegalPage>;
}
