/**
 * Red flag phrases (Phase 5 §5.1) — 106 display-facing flags grouped by theme.
 * `detection_tokens` are derived from the phrase text (2–5 lowercase tokens).
 */

export interface RedFlagPhrase {
  id: string;
  phrase: string;
  detection_tokens: string[];
  severity: "high" | "medium";
  category_hint: string[];
  user_explanation: string;
  icon_name: string;
}

type Hint = string[];

function tokens(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 4);
}

const DEFS: Array<
  [phrase: string, severity: "high" | "medium", hint: Hint, icon: string, why: string]
> = [
  // Urgency and pressure (16)
  ["Act within 24 hours", "high", ["phishing"], "Clock", "Real services rarely force an immediate deadline; pressure is a classic scam tactic."],
  ["Limited time offer", "medium", ["investment_crypto", "task_job"], "Timer", "Artificial scarcity pushes you to act before you can think or verify."],
  ["Your account will be deleted", "high", ["phishing"], "AlertTriangle", "Threatening deletion is meant to scare you into clicking quickly."],
  ["Respond immediately", "high", ["phishing", "impersonation"], "Flame", "Urgency is used to stop you checking whether the message is genuine."],
  ["Time-sensitive alert", "medium", ["phishing"], "Clock", "Fake urgency of this kind usually hides a credential-harvesting link."],
  ["Final warning", "high", ["phishing", "impersonation"], "AlertTriangle", "Scammers use countdown-style warnings to manufacture panic."],
  ["Last chance", "medium", ["investment_crypto", "task_job"], "Timer", "Pressure language is a red flag when paired with a payment or login request."],
  ["Expires tonight", "medium", ["phishing"], "Clock", "Expiring-offer language is designed to beat your better judgment."],
  ["Emergency verification needed", "high", ["phishing"], "ShieldAlert", "Legitimate firms do not demand emergency verification over text or DM."],
  ["Do not delay", "medium", ["impersonation"], "Flame", "Pressure phrases like this try to keep you from verifying the sender."],
  ["Immediate action required", "high", ["phishing"], "AlertTriangle", "Urgency around account access is a common phishing signature."],
  ["Reply before midnight", "medium", ["task_job"], "Clock", "A hard reply deadline is a pressure trick, not a real hiring practice."],
  ["Offer closes soon", "medium", ["task_job", "investment_crypto"], "Timer", "Closing-soon language rushes you into deals you have not verified."],
  ["Warning: inaction will result in", "high", ["impersonation"], "AlertTriangle", "Threats about inaction are meant to force an emotional reaction."],
  ["Must act now", "high", ["phishing", "impersonation"], "Flame", "Scammers insist on instant action so you cannot pause and check."],
  ["Act before your account is locked", "high", ["phishing"], "Lock", "Lock threats exploit fear of losing access to push a risky click."],

  // Money and payment (21)
  ["Upfront deposit required", "high", ["task_job"], "DollarSign", "Real jobs never ask you to pay a deposit to get started."],
  ["Pay via gift card", "high", ["impersonation", "task_job"], "Gift", "Gift cards are untraceable — a favorite payment method for scammers."],
  ["Send Bitcoin to claim", "high", ["investment_crypto"], "DollarSign", "Crypto payments cannot be reversed, which is exactly why scammers want them."],
  ["Wire transfer requested", "high", ["romance_social", "impersonation"], "DollarSign", "Wires to strangers are almost impossible to recover."],
  ["Reload Moneygram", "high", ["impersonation"], "DollarSign", "Moneygram reloads are untraceable and a known scam payment route."],
  ["Zelle payment to stranger", "high", ["task_job", "romance_social"], "DollarSign", "Zelle sends money instantly and usually cannot be undone."],
  ["Cash App required", "medium", ["task_job"], "Smartphone", "Insisting on one payment app is suspicious when the sender is a stranger."],
  ["Refund requires payment first", "high", ["phishing", "task_job"], "CreditCard", "A genuine refund never requires you to pay a fee or deposit first."],
  ["Processing fee to receive prize", "high", ["phishing"], "Gift", "Real prizes do not charge processing fees via gift card or wire."],
  ["Pay to unlock your package", "high", ["phishing"], "DollarSign", "Delivery companies do not hold parcels hostage for gift-card payments."],
  ["Investment with guaranteed returns", "high", ["investment_crypto"], "DollarSign", "No legitimate investment can guarantee returns — that is the bait."],
  ["Withdraw anytime you want", "medium", ["investment_crypto"], "DollarSign", "Easy-withdrawal promises are used to hook victims into depositing more."],
  ["Double your money", "high", ["investment_crypto"], "DollarSign", "Promises to double money quickly are a hallmark of Ponzi-style scams."],
  ["No-risk profit", "high", ["investment_crypto"], "DollarSign", "Any 'no-risk' profit offer is lying — investing always carries risk."],
  ["Send payment to receive job offer", "high", ["task_job"], "CreditCard", "Paying to receive a job offer is a textbook fake-job scam."],
  ["Reimbursement after you pay first", "high", ["task_job"], "DollarSign", "Scammers use fake reimbursements to make you pay upfront and lose it."],
  ["Venmo for job training", "high", ["task_job"], "Smartphone", "Employers do not charge training fees through peer payment apps."],
  ["Buy gift card and send photo", "high", ["impersonation"], "Gift", "Sending a photo of a gift card code hands over the full balance."],
  ["Crypto wallet required for job", "high", ["task_job"], "DollarSign", "Jobs that demand a crypto wallet are usually laundering or wallet-drain scams."],
  ["Unusual financial request from contact", "medium", ["romance_social", "impersonation"], "MessageCircle", "A sudden money request from a new contact deserves heavy skepticism."],
  ["Pay a fee to release your winnings", "high", ["investment_crypto", "phishing"], "Gift", "Winnings never need a release fee paid by the winner."],

  // Credential harvesting (16)
  ["Enter your password to verify", "high", ["phishing"], "Lock", "Legitimate services never ask for your password by message or email link."],
  ["Login credentials requested", "high", ["phishing"], "KeyRound", "Anyone asking for your login details is trying to steal the account."],
  ["Provide your SSN to confirm", "high", ["phishing", "impersonation"], "Lock", "Your Social Security number should never be shared over a link or DM."],
  ["Bank login required", "high", ["phishing"], "CreditCard", "Banks do not ask you to log in through links sent in messages."],
  ["Two-factor code asked for", "high", ["phishing"], "KeyRound", "Verification codes are yours alone — sharing one hands over the account."],
  ["Security question answers requested", "high", ["phishing"], "Lock", "Security answers are keys to your account and are never requested by email."],
  ["Full account number needed", "high", ["phishing"], "CreditCard", "Requests for full account numbers by message are credential theft."],
  ["Routing number requested", "high", ["phishing"], "CreditCard", "Your routing number plus other details can be used to drain accounts."],
  ["Verification code sent — share it", "high", ["phishing"], "KeyRound", "Codes sent to your phone exist only for you; sharing them is takeover."],
  ["Password reset link from unknown sender", "high", ["phishing"], "Mail", "Reset links from strangers are usually traps to capture your new password."],
  ["Card number needed for verification", "high", ["phishing"], "CreditCard", "Verification never requires handing over your full card number."],
  ["Date of birth plus SSN combo", "high", ["phishing", "impersonation"], "Lock", "DOB plus SSN together enables identity theft."],
  ["Mother's maiden name requested", "high", ["phishing"], "User", "Security-question answers are account keys and must stay private."],
  ["PIN number requested", "high", ["impersonation", "phishing"], "Lock", "No legitimate caller ever needs your PIN."],
  ["Screenshot of bank account asked for", "high", ["romance_social", "task_job"], "Camera", "Bank screenshots expose balances and account details to criminals."],
  ["Share your seed phrase", "high", ["investment_crypto"], "KeyRound", "Seed phrases unlock your whole wallet — anyone asking is a thief."],

  // Suspicious links (16)
  ["Shortened URL present", "medium", ["phishing", "qr_quishing"], "Link", "Short links hide the real destination, a classic phishing trick."],
  ["Mismatched domain name", "high", ["phishing"], "Globe", "If the link domain does not match the claimed sender, do not click."],
  ["Unusual TLD (.xyz, .tk, .cc)", "medium", ["phishing", "qr_quishing"], "Globe", "Odd endings like .xyz often signal disposable scam domains."],
  ["IP address as URL", "high", ["phishing"], "Globe", "Real services use named domains, not raw IP numbers in links."],
  ["Subdomain impersonating institution", "high", ["phishing"], "Link", "Tricky subdomains mimic trusted names to look legitimate."],
  ["URL with excessive parameters", "medium", ["phishing"], "Link", "Long cluttered URLs often hide tracking or fake login pages."],
  ["Punycode or homograph characters", "high", ["phishing"], "Globe", "Look-alike characters can fake a trusted domain name."],
  ["HTTP not HTTPS", "medium", ["phishing"], "Lock", "Plain HTTP links are not encrypted and are safer to avoid."],
  ["URL doesn't match sender's claimed identity", "high", ["phishing", "impersonation"], "Link", "A link that contradicts the sender's claim is a strong scam sign."],
  ["Multiple URL redirects implied", "medium", ["phishing"], "Link", "Redirect chains hide the final destination from you."],
  ["Domain registered recently", "medium", ["phishing"], "Globe", "Brand-new domains are often created for short-lived scams."],
  ["Free hosting subdomain", "medium", ["phishing"], "Globe", "Links on free-housing subdomains are frequently phishing pages."],
  ["Typosquatted institution name", "high", ["phishing"], "Link", "Misspelled look-alike domains are built to fool a quick glance."],
  ["QR code with unknown destination", "high", ["qr_quishing"], "Smartphone", "You cannot inspect a QR link before scanning — treat unknowns with care."],
  ["Link to Google Form requesting PII", "high", ["phishing", "task_job"], "Mail", "Forms collecting personal data by message are usually harvesting."],
  ["Shortened link in a text message", "high", ["phishing"], "MessageCircle", "Shortened links in texts hide where you are really being sent."],

  // Sender and identity (21)
  ["No verifiable sender identity", "medium", ["impersonation", "phishing"], "User", "If you cannot verify who sent it, treat the message as untrusted."],
  ["Contacted on unusual platform", "medium", ["romance_social", "task_job"], "Smartphone", "Scammers often move you to apps with weaker moderation."],
  ["Claims to be authority figure", "high", ["impersonation"], "ShieldAlert", "Fake authority is used to make you obey without questioning."],
  ["Unsolicited contact from stranger", "medium", ["romance_social", "task_job"], "User", "Unexpected outreach from strangers is where most scams begin."],
  ["Profile too perfect or new", "medium", ["romance_social"], "User", "Glossy new profiles are often fabricated personas."],
  ["Contact from unknown international number", "medium", ["impersonation"], "Phone", "Unexpected foreign numbers asking for money or codes are suspicious."],
  ["Recruiter with no company email domain", "high", ["task_job"], "Mail", "Real recruiters write from company domains, not free inboxes."],
  ["Claims exclusive connection to user", "medium", ["romance_social"], "MessageCircle", "Instant 'special connection' claims are love-bombing tactics."],
  ["Love bombing in first message", "high", ["romance_social"], "Flame", "Overwhelming affection immediately is manipulation, not romance."],
  ["Overly personal from first contact", "medium", ["romance_social"], "MessageCircle", "Strangers who get personal too fast are usually running a script."],
  ["Refuses video call", "medium", ["romance_social"], "Camera", "Avoiding video helps fake personas stay hidden."],
  ["Photos reverse-search to stock images", "high", ["romance_social", "impersonation"], "Camera", "Stock-photo profiles are fabricated identities."],
  ["Claims to know user personally but can't verify", "high", ["impersonation"], "User", "Vague familiarity claims are classic impersonation openers."],
  ["Sender name doesn't match email domain", "high", ["phishing", "impersonation"], "Mail", "A mismatch between name and domain signals a spoofed sender."],
  ["Foreign number with local area code prefix", "medium", ["impersonation"], "Phone", "Spoofed numbers can fake a local area code."],
  ["Says they got your number from a list", "medium", ["task_job", "impersonation"], "Smartphone", "Bulk-contacted numbers are often part of scam campaigns."],
  ["Impersonates official account with slight variation", "high", ["impersonation"], "User", "Near-miss handles are designed to pass a quick glance."],
  ["No physical address provided", "medium", ["task_job", "romance_social"], "Globe", "Legitimate organizations provide verifiable contact details."],
  ["Uses first name immediately without introduction", "medium", ["romance_social", "phishing"], "MessageCircle", "Instant familiarity is a social-engineering opener."],
  ["Requests silence or secrecy", "high", ["sextortion", "impersonation"], "EyeOff", "Secrecy protects the scammer, not you — tell someone you trust."],
  ["Account created hours ago with stolen photos", "high", ["romance_social", "impersonation"], "Camera", "Fresh accounts with stolen photos are typical scam personas."],

  // Threat and coercion (16)
  ["Legal threat if no response", "high", ["impersonation", "phishing"], "Scale", "Legal threats by message to force payment are almost always fake."],
  ["Arrest threatened", "high", ["impersonation"], "ShieldAlert", "Real agencies do not threaten arrest over gift-card payments."],
  ["Claims to have compromising material", "high", ["sextortion"], "EyeOff", "Blackmail claims are designed to panic you into paying."],
  ["Threatens to share images", "high", ["sextortion"], "Camera", "Threats to leak images are sextortion — do not pay, get help."],
  ["Demands silence or else", "high", ["sextortion", "impersonation"], "EyeOff", "Silence demands isolate you from people who could help."],
  ["Blackmail language", "high", ["sextortion"], "ShieldAlert", "Blackmail is a crime — preserve evidence and report it."],
  ["Says police are coming", "high", ["impersonation"], "ShieldAlert", "Fake police pressure is used to force rushed payments."],
  ["Account deletion threatened", "high", ["phishing"], "AlertTriangle", "Deletion threats are scare tactics to rush a click."],
  ["Lawsuit mentioned", "medium", ["impersonation"], "Scale", "Lawsuit mentions in scam messages are pressure, not process."],
  ["Deportation threat", "high", ["impersonation"], "ShieldAlert", "Immigration threats exploit fear to extract money or data."],
  ["Credit score threat", "medium", ["phishing"], "CreditCard", "Credit-score scare tactics push victims toward hoax settlements."],
  ["Says family will be contacted", "high", ["sextortion", "impersonation"], "Phone", "Threatening family contact is coercion — reach out for support."],
  ["Criminal charges implied", "high", ["impersonation"], "Scale", "Vague criminal-charge threats are pressure scripts, not real notices."],
  ["Demands ransom", "high", ["sextortion"], "DollarSign", "Ransom demands are extortion; preserve evidence and report."],
  ["Threatens public exposure", "high", ["sextortion"], "EyeOff", "Exposure threats aim to shame you into paying — help exists."],
  ["Threatens to hurt you or someone you love", "high", ["sextortion", "impersonation"], "Phone", "Any safety threat should be reported to local emergency services."],
];

export const redFlagPhrases: RedFlagPhrase[] = DEFS.map(
  ([phrase, severity, category_hint, icon_name, user_explanation], i) => ({
    id: `rf_${String(i + 1).padStart(3, "0")}`,
    phrase,
    detection_tokens: tokens(phrase),
    severity,
    category_hint,
    user_explanation,
    icon_name,
  }),
);

const BY_PHRASE = new Map(
  redFlagPhrases.map((f) => [f.phrase.toLowerCase(), f] as const),
);

/** Case-insensitive exact-phrase lookup used by RedFlagsList. */
export function findRedFlagPhrase(flag: string): RedFlagPhrase | undefined {
  return BY_PHRASE.get(flag.trim().toLowerCase());
}
