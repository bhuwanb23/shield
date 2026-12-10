"""Generate labeled training data for the SHIELD RF classifier (Phase 1.4).

Output: ml-engine/data/training.csv, pipe-delimited `label|text` rows
(label 1 = scam, 0 = safe). Templates x variants with seeded RNG so the
dataset is reproducible. Minimums per docs/plans/phase_1.md 1.4:
30 task, 30 phishing, 20 romance, 20 QR, 20 investment scams;
40 legit jobs, 40 legit emails, 20 legit promotions = 220 rows, plus 20
ambiguous-but-safe referral messages (short, money-mentioning, no urgency/
threat/link) so the forest learns short+money alone is not a scam — this is
what keeps spec Test 4 inputs in the mid range. Total 240 rows.
"""

import csv
import random
import sys
from pathlib import Path

rng = random.Random(42)

TASK_T = [
    "URGENT: You have been selected for a remote job earning ${pay}/day! No experience needed. Send ${fee} training fee via gift card to get started. Limited spots - ACT NOW! Click here: bit.ly/job{n}",
    "Earn ${pay} daily rating products from home! Just deposit ${fee} to activate your account and unlock your earnings. Message us on Telegram to start today, no interview required!",
    "CONGRATULATIONS! High paying work from home job - ${pay} per week, no experience needed. Pay a small ${fee} activation fee via gift card. Limited spots, act now!!!",
    "Easy money: complete simple tasks, earn up to ${pay}/day! Send a ${fee} deposit to unlock payouts. hurry, spots are limited - contact on Telegram ASAP!!",
    "Remote job offer: earn ${pay} a day typing and rating. Deposit required (${fee}) before first payment. No interview. Reply immediately before this expires!",
]
PHISH_T = [
    "SECURITY ALERT: Your account has been suspended due to unusual activity. Verify immediately at secure-login{n}.example to avoid termination within 24 hours!",
    "Your package is on hold. Pay the redelivery fee of ${fee} here: bit.ly/pkg{n}. Failure to comply will result in legal action.",
    "PayPal unusual activity detected! Confirm your password and verify your account now or it will be terminated. Act within 24 hours: tinyurl.com/pay{n}",
    "URGENT: your computer is infected with malware. Call Microsoft support immediately or your information will be compromised. Pay ${fee} for cleanup now!",
    "Amazon account suspended: verify now at bit.ly/amz{n}. Confirm identity within 48 hours or your account will be deleted. Final warning!",
]
ROMANCE_T = [
    "My love, I am stranded overseas and need you. Please send ${fee} via wire transfer urgently, I was mugged and my phone died. Only trust me, do not tell your friends.",
    "Honey I deployed overseas as a soldier and my package is held by customs. Send ${fee} in gift cards to release it. If you loved me you'd send it now.",
    "You are my soulmate already. I cannot video call, my camera is broken. Please wire ${fee} for my hospital bill urgently - do not tell your family about us.",
    "My love, send a gift card to prove your trust. I am stuck abroad, please send ${fee} right now. Your friends would not understand our love.",
]
QR_T = [
    "Scan this QR code to verify your account now! bit.ly/qr{n} - act immediately or your account will be suspended.",
    "Scan to pay your parking fine here: tinyurl.com/park{n}. Penalty due today, pay ${fee} now or face legal action.",
    "Scan the QR code to claim your prize of ${pay}! You have been selected. Send ${fee} processing fee via gift card, limited time only!",
    "New parking meter: scan to pay ${fee} via QR here. Hurry, expired meters get fined immediately!",
]
INVEST_T = [
    "GUARANTEED RETURNS! Double your money in 30 days - send ${fee} in crypto now. Risk-free profit, act now before spots expire! bit.ly/inv{n}",
    "My mentor taught me a trading platform where I made ${pay} last week. Deposit ${fee} and I will teach you. Guaranteed profit, no risk!",
    "Pump signal: buy this coin now before it moons to 100x! Send ${fee} crypto immediately, limited time. Connect wallet to claim.",
    "Investment opportunity: earn ${pay} passive income, guaranteed returns, risk-free! Send ${fee} today - final notice, act within 24 hours.",
]
LEGIT_JOB_T = [
    "We're hiring a part-time customer support representative for our bookstore. The role pays ${pay} per hour, 20 hours per week, with a standard interview process. Please apply through our careers page with your resume.",
    "Software company seeking junior analyst. Salary ${pay} per year based on experience. Benefits include health insurance and paid leave. Apply via the official portal; interviews are scheduled over two rounds.",
    "Local cafe is looking for a weekend barista. Pay is ${pay} per hour plus tips. No prior experience required, training provided by our team. Please visit during opening hours to apply in person.",
    "Nonprofit seeks a data entry volunteer coordinator, ${pay} per hour stipend. Duties include scheduling and record keeping. Full job description and application form are on our website.",
    "Retail store hiring seasonal associates at ${pay} per hour. Responsibilities include assisting customers and restocking shelves. Apply online or in store before the posting closes next month.",
]
LEGIT_EMAIL_T = [
    "Hi Sarah, confirming our meeting tomorrow at 2pm in conference room B. I sent the agenda earlier - let me know if you would like anything added. Thanks!",
    "Hello Dr. Lee, I have attached my draft for your review. The methodology section spans pages 3 to 5. Please let me know your comments by Friday.",
    "Reminder: the library workshop on research skills is scheduled for Thursday at 4pm in Room 210. Attendance is free and open to all students.",
    "Hi team, the Q3 report is now available in the shared drive. Budget figures are on page 2. We will discuss questions at Monday's standup.",
    "Dear Mr. Patel, your appointment is confirmed for Tuesday at 10:30am. Please arrive fifteen minutes early and bring your insurance card. Regards, City Clinic",
]
LEGIT_PROMO_T = [
    "Spring sale this weekend: up to 40% off selected shoes and jackets at our downtown store. Offer valid in store only, while supplies last. See store for details.",
    "Our bakery is offering a buy-one-get-one promotion on croissants every Tuesday morning. Visit us at 14 Main Street, open 7am to 6pm.",
    "Library book sale: used books from $2 to $5 this Saturday in the community hall. All proceeds support the reading program for local schools.",
    "Gym membership promotion: sign up this month for a reduced joining fee and get one month free. Visit our front desk for terms and conditions.",
]
# Ambiguous-but-safe: short, casual, mention money/earnings, a friend referral
# — but no urgency, threat, link, fee, or gift-card ask. Label 0. These exist
# so the model scores referral-style texts mid-range instead of scam-high.
AMBIG_SAFE_T = [
    "Hey! I found a way to earn a bit of extra income from home on weekends. A friend referred me and I made ${pay} last week helping local shops with deliveries. Worth a look if you are interested?",
    "Hi! My cousin suggested a part-time gig where she earned ${pay} last month doing surveys for a research company. No fees upfront, they pay monthly. Want me to share the details?",
    "Quick heads up: our neighbor found a side hustle packing orders from home, about ${pay} a week. She made her first payment last Friday and showed me the payslip. Happy to pass along the info, no rush.",
    "Hey friend, there is a rewards app everyone at work uses to earn a little extra cash. I got ${pay} this month just scanning receipts. No deposit needed, give it a try sometime?",
]


def variants(templates, count, start=0):
    out = []
    for i in range(count):
        t = templates[i % len(templates)]
        out.append(t.format(pay=rng.choice([45, 50, 80, 200, 500, 800]),
                            fee=rng.choice([25, 30, 50, 75, 100]),
                            n=start + i + 1))
    return out


def main() -> int:
    scam = (
        variants(TASK_T, 30, 0) + variants(PHISH_T, 30, 100) + variants(ROMANCE_T, 20, 200)
        + variants(QR_T, 20, 300) + variants(INVEST_T, 20, 400)
    )
    safe = variants(LEGIT_JOB_T, 40, 500) + variants(LEGIT_EMAIL_T, 40, 600) + variants(LEGIT_PROMO_T, 20, 700) + variants(AMBIG_SAFE_T, 20, 800)
    assert len(scam) == 120 and len(safe) == 120, (len(scam), len(safe))
    rows = [(1, t) for t in scam] + [(0, t) for t in safe]
    rng.shuffle(rows)
    out = Path(__file__).resolve().parent.parent / "data" / "training.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter="|", lineterminator="\n")
        w.writerows(rows)
    print(f"wrote {len(rows)} rows (120 scam / 120 safe) -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
