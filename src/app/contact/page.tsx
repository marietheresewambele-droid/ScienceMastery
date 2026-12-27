import type { Metadata } from "next";
import { ContactEmail, LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { OPERATOR } from "@/lib/legal";

export const metadata: Metadata = { title: "Contact and about | BrainSoma", description: "Who runs BrainSoma and how to get in touch." };

export default function ContactPage() {
  return <LegalPage title="Contact and about" dated={false} intro={<>BrainSoma is a free website that helps students revise GCSE Biology, Chemistry and Physics. It is run by {OPERATOR}.</>}>
    <LegalSection title="Get in touch">
      <LegalList items={[
        <><strong>Questions, mistakes or problems:</strong> <ContactEmail /></>,
        <><strong>Privacy requests and complaints:</strong> <ContactEmail />, with “Privacy” or “Data complaint” in the subject line</>,
      ]} />
    </LegalSection>
    <LegalSection title="BrainSoma and exam boards">
      <p>BrainSoma is independent and is not affiliated with or endorsed by AQA, Pearson Edexcel or any other exam board.</p>
    </LegalSection>
  </LegalPage>;
}
