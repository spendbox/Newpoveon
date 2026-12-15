import type { Metadata } from "next";
import { monthsText } from "@/lib/plan/perks";
import Link from "next/link";
import { consultsOn, perkText } from "@/lib/help";
import { site } from "@/config/site";
import { LegalPage } from "@/components/legal-page";
import { discountLabel } from "@/lib/plan/perks";
import { loadPlanSettings } from "@/lib/plan/settings";
import { callSettings } from "@/lib/pove-call/server";
import { MAX_TOPUP, MIN_TOPUP } from "@/lib/pove-call/util";

export const metadata: Metadata = { title: "Terms of use", description: "The terms for using Poveon's health check, lab tests and other services." };

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const L = site.legal;
  const [plan, pove] = await Promise.all([loadPlanSettings(), callSettings()]);
  const perk = discountLabel(plan.discount);
  const mail = <a href={`mailto:${L.email}`}>{L.email}</a>;
  return (
    <LegalPage
      title="Terms of use"
      intro={
        <p>
          These terms are an agreement between you and {L.name} (&ldquo;Poveon&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) for using our website and services. By using Poveon you agree to them, so please read them carefully. Our <Link href="/privacy">privacy notice</Link> explains how we handle your information.
        </p>
      }
      sections={[
        {
          id: "emergency", title: "Not for emergencies",
          body: (
            <p className="rounded-[var(--radius-md)] bg-act-bg p-4 font-medium text-act-text">
              Poveon is not an emergency service. If you have chest pain, trouble breathing, signs of a stroke, heavy bleeding, thoughts of harming yourself or any other emergency, <strong>call 112 or go to the nearest hospital now</strong>.
            </p>
          ),
        },
        {
          id: "check", title: "The health check gives estimates, not a diagnosis",
          body: (
            <>
              <p>The health check uses published, validated screening tools to estimate things like your heart age, diabetes risk, sleep, mood and wellbeing. The results depend on the answers you give, are <strong>estimates only</strong>, and are <strong>not a diagnosis</strong> or a substitute for seeing a doctor.</p>
              <p>Our health guides are general information, not personal medical advice. Always talk to a doctor before making changes to medicines or treatment.</p>
            </>
          ),
        },
        {
          id: "who", title: "Who can use Poveon",
          body: <p>You must be 18 or over and able to agree to these terms. The information you give must be true and your own. You may book a consult for someone else only with their permission.</p>,
        },
        {
          id: "family", title: "Adding family members",
          body: (
            <ul>
              <li>You can add as many family members as you like in <Link href="/account/family">My family</Link> and use checks that fit their age. Each person is paid for one month at a time, at the price shown before you pay. Nothing renews automatically. When a month ends, what&apos;s saved stays viewable; renew to run new checks.</li>
              <li>You can <Link href="/family-check">start a check for a family member</Link> before you have an account. Paying saves it and creates your account with the email you give.</li>
              <li>You may add a grown-up (18 or over) only if they know and agree. You may add a child only if you are their parent or legal guardian. We record the confirmation you give when you add someone.</li>
              <li>If you answer for someone, give your honest best answers. Results are only as good as the answers, and questions about feelings are left out because only the person can answer those.</li>
              <li>If you send a family member a private link, they choose whether to answer. What they answer is saved to your family record, except their wellbeing, mood and worry answers, which are shown only to them.</li>
              <li>Family checks are screening tools, not a diagnosis. For a child, the clinic, vaccination card and their doctor are the final word.</li>
              <li>You can change or remove a family member at any time. Removing them deletes everything saved for them.</li>
            </ul>
          ),
        },
        {
          id: "account", title: "Your account",
          body: (
            <ul>
              <li>You can create an account with your email and a password. Keep your password private and your email account secure; you are responsible for activity on your account.</li>
              <li>Tell us straight away at {mail} if you think someone else has used your account.</li>
              <li>You can delete your account at any time in <Link href="/account/settings">Settings</Link>.</li>
            </ul>
          ),
        },
        // Doctor consults are paused (features.consults): their terms come back when consults do.
        ...(consultsOn ? [
        {
          id: "consults", title: "Doctor consults",
          body: (
            <>
              <ul>
                <li>Consults are provided by doctors registered with the <strong>Medical and Dental Council of Nigeria</strong>, by phone or video, at the start time you choose (or a time we agree with you).</li>
                <li>The fee is always shown before you pay. You pay securely through <strong>Paystack</strong>; your booking is confirmed once Paystack confirms the payment.</li>
                <li>Your doctor will call the number you give at the start time. Please be somewhere you can talk privately.</li>
                <li>A remote consult has limits. Your doctor may advise tests, a medicine, or seeing a doctor in person, and may decide a remote consult isn&apos;t safe for your situation.</li>
                <li>Prescriptions are only given when your doctor decides they are right for you.</li>
              </ul>
            </>
          ),
        },
        {
          id: "refunds", title: "Rescheduling, cancellations and refunds",
          body: (
            <ul>
              <li><strong>If we can&apos;t hold your consult</strong> at the time booked, we will offer you a new time or a full refund, whichever you prefer.</li>
              <li><strong>If you need to change or cancel</strong>, tell us at least 2 hours before the start time by email ({mail}), phone or WhatsApp, and we will move your consult or give you a full refund.</li>
              <li><strong>If you miss your consult</strong> without telling us, and the doctor tried to reach you at the start time, the fee is not refunded, but we will try to offer you another time.</li>
              <li>Refunds go back to the card or account you paid with, usually within 5 to 10 working days, depending on your bank.</li>
            </ul>
          ),
        },
        ] : []),
        {
          id: "plan", title: "The health check and your plan",
          body: (
            <ul>
              {plan.price === 0 ? (
                <li>{site.appName} is <strong>free to use for now</strong>: the health check, your full results, your personal plan and My family. Calls with Dr Pove are paid per minute (see <a href="#dr-pove">Calls with Dr Pove</a>). If we ever start charging, we&apos;ll tell you first, and nothing you&apos;ve already saved will be locked. If anything urgent shows up, such as very high blood pressure or thoughts of harming yourself, we always show it.</li>
              ) : (<>
              <li>Answering the health check is free. Seeing your full results costs <strong>₦{plan.price.toLocaleString("en-NG")} per check</strong>, paid once through Paystack. It includes a <strong>personal plan for {monthsText(plan.months)}</strong>, made from your results. If anything urgent shows up, such as very high blood pressure or thoughts of harming yourself, we always show it, whether or not you pay.</li>
              <li>While your plan is active, <strong>taking the check again is free</strong>: use the same email and log in, and you won&apos;t be charged. Once your plan ends, a new paid check starts a new {plan.months}-month plan. Nothing renews automatically; we&apos;ll remind you before your plan ends.</li>
              </>)}
              <li>When you pay, we create a Poveon account for your email if you don&apos;t have one, so your results and plan are kept safe. You log in with a code sent to that email.</li>
              <li>Your plan gives general lifestyle guidance based on published guidelines. It is not medical treatment. If you have a heart condition, diabetes, are pregnant, or get chest pain, dizziness or unusual breathlessness when active, talk to a doctor before starting or stepping up.</li>
              <li>Because your results are shown as soon as you pay, <strong>health check payments are not refundable</strong>. If you were charged twice or a payment went wrong, email {mail} and we will put it right.</li>
              {perk && consultsOn && <li>While your plan is active, you get <strong>{perk}</strong> every doctor consultation, applied automatically when you book while logged in. We may change this perk for future bookings; it never changes a consult you have already paid for.</li>}
              {perk && !consultsOn && <li>While your plan is active, you get <strong>{perkText(perk)}</strong>. Mention that you&apos;re a plan member when you book on WhatsApp and we&apos;ll apply it. We may change this perk for future bookings; it never changes a test you have already paid for.</li>}
              <li>You can change your plan or switch off reminder emails at any time.</li>
            </ul>
          ),
        },
        {
          id: "dr-pove", title: "Calls with Dr Pove",
          body: (
            <ul>
              <li><strong>Dr Pove is an AI doctor model, not a human doctor.</strong> It takes your history and gives health guidance, but it cannot examine you, its guidance is <strong>not a diagnosis</strong>, and it never tells you to start, stop or change a medicine. It is <strong>not for emergencies</strong>: call 112 or go to the nearest hospital. If Dr Pove says you should see a doctor, please do.</li>
              {pove.price > 0 ? (<>
                <li><strong>Calls use minutes.</strong> You add minutes on the Dr Pove page, {MIN_TOPUP} to {MAX_TOPUP} at a time, at <strong>₦{pove.price.toLocaleString("en-NG")} a minute</strong>. The total is shown before you pay, and you pay securely through Paystack. A consultation usually takes 5 to 10 minutes.</li>
                <li>A call only uses the time you actually talk, and stops when your minutes run out. Minutes you don&apos;t use stay in your account for your next call. Each call starts fresh, but Dr Pove remembers your earlier calls unless you delete them.</li>
                {pove.freeMinutes > 0 && <li><strong>New users get {pove.freeMinutes} free minutes, once per person</strong>, the first time they open Dr Pove. We may also give free minutes as a gift. Free and gifted minutes have no cash value and can&apos;t be exchanged for money or moved to another account.</li>}
                <li>If we change the price per minute, it only applies to minutes bought after the change. Minutes you already have keep working.</li>
                <li><strong>Minutes you buy are not refundable</strong> once added to your account, because you can use them whenever you like. If you were charged twice, a payment went wrong, or a call failed because of a problem on our side, email {mail} and we will put it right, by giving the minutes back or refunding you.</li>
              </>) : (
                <li>Calls with Dr Pove are <strong>free for now</strong>, up to {pove.minutes} minutes each. If we start charging, we&apos;ll show the price before you start a call.</li>
              )}
              <li>Your call is saved as text, with a written summary and a plan on your Home page. You can delete a call, or all of them, at any time; this also removes what Dr Pove learned from it. See our <Link href="/privacy">privacy notice</Link> for how calls are handled.</li>
              <li>Please only talk about your own health, or that of a family member who has agreed, and don&apos;t try to misuse Dr Pove.</li>
            </ul>
          ),
        },
        {
          id: "tests", title: "Lab tests and medicines",
          body: (
            <ul>
              <li>Lab tests and medicines are arranged through partner labs and licensed pharmacies, on WhatsApp. We confirm the price, timing and any delivery fee with you before you pay anything.</li>
              <li><strong>Prescription medicines</strong> are only supplied with a valid prescription, {consultsOn ? "from one of our doctors or your own." : "from a doctor."}</li>
              <li>Medicines are sourced from licensed suppliers. You can check any medicine&apos;s registration on the NAFDAC website.</li>
              <li>The partner lab or pharmacy is responsible for the test or medicine it provides.</li>
              <li><strong>Biological Age Check:</strong> our team enters your lab results into Poveon, which works out your biological age using a published formula (Levine&apos;s PhenoAge, 2018) and shows it on your dashboard. It is an <strong>estimate, not a diagnosis</strong>. It was developed using data from adults in the United States, and a recent illness can raise it for a while.</li>
              <li>Every account has a <strong>Poveon ID</strong> (like PV-7K3M9Q). Please share it when you message us, so we can match your request and results to your account.</li>
            </ul>
          ),
        },
        {
          id: "use", title: "Using Poveon fairly",
          body: (
            <>
              <p>You agree not to:</p>
              <ul>
                <li>give false information or pretend to be someone else;</li>
                <li>misuse, copy, disrupt or try to break into the website or other people&apos;s accounts;</li>
                <li>abuse or threaten our doctors or staff;</li>
                <li>use Poveon for anything unlawful.</li>
              </ul>
              <p>We may suspend or close an account that breaks these rules.</p>
            </>
          ),
        },
        {
          id: "ip", title: "Our content",
          body: <p>The Poveon name, logo, website, designs and written content belong to {L.name} or our licensors. You may use them only to use our services for yourself. The screening tools we use belong to their authors and are credited on our site.</p>,
        },
        {
          id: "liability", title: "Our responsibility to you",
          body: (
            <>
              <p>We provide Poveon with reasonable care and skill. But because the health check gives estimates based on your own answers, we are not responsible for decisions you make based only on your results without seeing a doctor.</p>
              <p>As far as the law allows, we are not liable for indirect or unforeseeable losses, or for problems caused by things outside our reasonable control (such as network outages). Where we are liable, our total liability to you for any one consult or service is limited to the amount you paid for it.</p>
              <p>Nothing in these terms limits any rights you have under the <strong>Federal Competition and Consumer Protection Act 2018</strong>, or our liability for death or personal injury caused by our negligence, or for fraud.</p>
            </>
          ),
        },
        {
          id: "changes", title: "Changes to these terms",
          body: <p>We may update these terms from time to time. We will show the new effective date at the top, and tell you by email or on the site if the changes are significant. The terms in place when you book a consult apply to that consult.</p>,
        },
        {
          id: "law", title: "Law and disputes",
          body: <p>These terms are governed by the laws of the Federal Republic of Nigeria. If you have a complaint, please contact us first at {mail} and we will try to resolve it quickly. If we can&apos;t, the courts of Lagos State will have jurisdiction.</p>,
        },
        {
          id: "contact", title: "Contact us",
          body: <p>{L.name}, {L.address}. Email {mail} or call <a href={`tel:${L.phoneIntl}`}>{L.phone}</a>.</p>,
        },
      ]}
    />
  );
}
