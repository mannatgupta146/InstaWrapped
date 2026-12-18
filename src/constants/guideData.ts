export interface GuideStep {
  step: number;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const DOWNLOAD_STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Open Instagram Accounts Center",
    description:
      "Go to Instagram Settings -> Accounts Center -> Your information and permissions -> Download your information.",
  },
  {
    step: 2,
    title: "Select Download or transfer information",
    description:
      "Choose your Instagram profile, then pick 'Some of your information' (or 'All available information' for the fullest Wrapped).",
  },
  {
    step: 3,
    title: "Choose Download to device & JSON format",
    description:
      "Pick 'Download to device', set Date range (Last year or All time), and set Format to JSON (much more accurate than HTML).",
  },
  {
    step: 4,
    title: "Upload the .zip file directly here",
    description:
      "Once Instagram emails you the ZIP link, download it and drop the whole .zip file above. No unzipping needed!",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How long does the Instagram export take?",
    answer:
      "It varies. Small accounts often get the download in minutes. Larger accounts, or All time requests, can take hours and sometimes a few days. Instagram sends a notification when it is ready.",
  },
  {
    question: "Is it safe to use my export?",
    answer:
      "Your export is sensitive because it can contain messages and login history. Never send it to a stranger, never share your Instagram password, and keep the ZIP in a place only you control. This app parses everything locally in your browser.",
  },
  {
    question: "JSON or HTML: which format should I choose?",
    answer:
      "Choose JSON if you can. JSON keeps usernames, titles, and timestamps in a clean structure, so counts and charts are more accurate. HTML is still supported as a fallback.",
  },
  {
    question: "Why did public username lookup fail?",
    answer:
      "Instagram can block automated profile requests, and public proxy services can be slow, rate-limited, or down. If every route fails, use the Paste button or upload your own export ZIP for the full Wrapped.",
  },
  {
    question: "Can a username lookup show my messages or top friends?",
    answer:
      "No. Messages, top friends, saved posts, and searches are never public. Only your own Instagram export ZIP contains that history.",
  },
];
