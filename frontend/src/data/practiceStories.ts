// Practice Room game data. 100% fake chats. No real person, no real account.
// Each step: scammer sends a message, you pick a reply. Safe replies are
// green, risky replies show a warning and a reason. Score counts safe picks.

export interface PracticeReply {
  text: string;
  safe: boolean;
  reason: string;
}

export interface PracticeStep {
  scammer: string;
  replies: PracticeReply[];
}

export interface PracticeStory {
  id: string;
  title: string;
  tag: string;
  intro: string;
  steps: PracticeStep[];
  lesson: string;
}

export const PRACTICE_STORIES: PracticeStory[] = [
  {
    id: "fake-job",
    title: "The Fake Job",
    tag: "Job scam",
    intro: "A stranger messages you about easy work from home.",
    steps: [
      {
        scammer:
          "Hi! I saw your profile. We need people to like videos from home. You can earn $50 a day. No experience needed!",
        replies: [
          {
            text: "Great, where do I sign up? Send me the link!",
            safe: false,
            reason:
              "Stop. Real employers do not pay you just to like videos. Check the company name on its own first.",
          },
          {
            text: "Who is your company? What is the company email or website?",
            safe: true,
            reason:
              "Good. You asked who they are before you shared anything. A real company can answer this fast.",
          },
        ],
      },
      {
        scammer:
          "Nice try. First task: like 5 videos, send screenshots, and we pay you $10 now as a test. Just a small fee of $20 to activate your account.",
        replies: [
          {
            text: "A fee to get paid? Real jobs never ask you to pay first. Goodbye.",
            safe: true,
            reason:
              "Exactly right. Any job that asks you to pay money first is a scam. You lose the fee and get nothing.",
          },
          {
            text: "Okay, I will pay the $20 fee. How do I pay?",
            safe: false,
            reason:
              "No. Pay-first jobs are fake. Scammers take the fee and block you. Real employers pay you, you never pay them.",
          },
        ],
      },
      {
        scammer:
          "You are wasting time. This offer ends in 10 minutes. Pay now or lose the job forever!",
        replies: [
          {
            text: "Pressure means scam. I am not paying. I will stop chatting now.",
            safe: true,
            reason:
              "Strong move. Scammers rush you so you cannot think. Slow down, check, and walk away.",
          },
          {
            text: "Okay okay, do not rush me, I am paying right now!",
            safe: false,
            reason:
              "Urgency is the trap. The countdown is fake and made to scare you. Pause, breathe, then check.",
          },
        ],
      },
    ],
    lesson:
      "Real jobs never ask you to pay first. Like-for-pay offers are fake. If you get one, stop and tell a trusted adult.",
  },
  {
    id: "gift-card-prize",
    title: "The Gift Card Prize",
    tag: "Prize scam",
    intro: "A message says you won a big prize. You only need to pay a small fee.",
    steps: [
      {
        scammer:
          "CONGRATS! You won a $500 gift card! To claim it, pay a $25 delivery fee with a gift card code.",
        replies: [
          {
            text: "I never entered a contest. This is fake. I will ask a trusted adult.",
            safe: true,
            reason:
              "Perfect. You did not enter, so you cannot win. Real prizes do not ask for gift card codes.",
          },
          {
            text: "Wow, $500! Here is my info so I can claim it fast.",
            safe: false,
            reason:
              "Stop. If you never entered, you never won. Scammers use free prizes to steal your details.",
          },
        ],
      },
      {
        scammer:
          "Your prize expires in 5 minutes! Send the $25 gift card code NOW or lose $500 forever!",
        replies: [
          {
            text: "Gift card codes cannot be taken back. I am not sending any code.",
            safe: true,
            reason:
              "Right. A gift card code is cash. Once you send it, it is gone forever. Real companies never ask for codes.",
          },
          {
            text: "Hurry, I do not want to lose it. Sending the code now!",
            safe: false,
            reason:
              "That is the trap. Countdown timers are fake and made to make you panic. Slow down and check with an adult.",
          },
        ],
      },
      {
        scammer: "Last chance! Send your bank card number too so we can verify your prize.",
        replies: [
          {
            text: "Never share bank details in chat. I am blocking you now.",
            safe: true,
            reason:
              "Exactly. Never write card numbers or PINs in chat. Block and report the sender.",
          },
          {
            text: "Okay, here is my card number. Please send my prize.",
            safe: false,
            reason:
              "Never share bank details in chat. Scammers use them to steal your money. Block and tell an adult now.",
          },
        ],
      },
    ],
    lesson:
      "You cannot win a contest you never entered. Gift card codes are cash. Never send codes or bank details in chat.",
  },
  {
    id: "fake-bank",
    title: "The Fake Bank Message",
    tag: "Bank scam",
    intro: "A text looks like it is from your bank. It says your account is locked.",
    steps: [
      {
        scammer:
          "Your bank account is LOCKED. Tap this link now to unlock it: secure-bank-login.example",
        replies: [
          {
            text: "I will not tap the link. I will open my bank app myself to check.",
            safe: true,
            reason:
              "Perfect. Always open the real app yourself. Never trust links in texts, even ones that look official.",
          },
          {
            text: "My account is locked?! Clicking the link right now!",
            safe: false,
            reason:
              "That link is the trap. It opens a fake page that steals your password. Open the real bank app yourself instead.",
          },
        ],
      },
      {
        scammer: "If you do not verify in 10 minutes, we will close your account forever!",
        replies: [
          {
            text: "Real banks do not threaten like this. I will call the number on my bank card.",
            safe: true,
            reason:
              "Strong. Real banks do not scare you with countdowns. Call the number on the back of your card to check.",
          },
          {
            text: "Please do not close it! Tell me what code to send you.",
            safe: false,
            reason:
              "Never send codes to a chat sender. Real banks never ask for codes in texts. Call your bank on its real number.",
          },
        ],
      },
      {
        scammer: "Send us the 6-digit code we just sent you so we can unlock your account.",
        replies: [
          {
            text: "No. That code is mine. I am calling my bank now and blocking this number.",
            safe: true,
            reason:
              "Exactly right. Codes prove it is you. Never share a code with anyone, even someone who claims to be your bank.",
          },
          {
            text: "Here is the code: 483920. Please unlock my account.",
            safe: false,
            reason:
              "That code lets a scammer into your account. Never share codes with anyone. Call your bank and block this sender.",
          },
        ],
      },
    ],
    lesson:
      "Banks do not send scary links. Open the app yourself, call the number on your card, and never share codes.",
  },
];

export function scorePercent(safeCount: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((safeCount / total) * 100);
}

export function scoreVerdict(percent: number): string {
  if (percent === 100) return "Scam-proof. You spotted every trap.";
  if (percent >= 66) return "Strong. You caught most traps.";
  if (percent >= 34) return "Good start. Watch for the warning signs below.";
  return "The scammer got you this time. Read the reasons and try again.";
}
