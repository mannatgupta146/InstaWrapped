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
      "Pick 'Download to device', set Date range (Last year or All time) and set Format to JSON (much more accurate than HTML).",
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
    question: "Does Instagram have an official Wrapped?",
    answer:
      "Instagram does not publish an official Spotify-style Wrapped report for your likes, DMs and searches. You can get your own 2026 Instagram Wrapped safely by downloading your official Instagram data export ZIP and parsing it locally here.",
  },
  {
    question: "How do I get my Instagram Wrapped 2026?",
    answer:
      "Request your account information in JSON format from Instagram Accounts Center (Download to device), wait for the ZIP email link, then upload the .zip file directly on InstaWrapped without unzipping or entering a password.",
  },
  {
    question: "Is it safe to upload my Instagram file here?",
    answer:
      "Yes. Your file stays on your own device and is read right inside your browser. Nothing is uploaded to any server and we never ask for your Instagram password.",
  },
  {
    question: "How long does Instagram take to prepare my file?",
    answer:
      "Smaller accounts usually get the download within a few minutes. Bigger accounts or All time exports can take a few hours or up to a couple of days. Instagram will notify you as soon as it is ready.",
  },
  {
    question: "Why should I untick Media (photos and videos)?",
    answer:
      "Photos and videos make the download file huge and slow to prepare. We only read your activity stats like likes, comments, messages and followers, so unticking Media keeps your file small and fast.",
  },
  {
    question: "JSON or HTML: which one should I pick?",
    answer:
      "Pick JSON if you see it. It keeps names, dates and counts neat so your Wrapped is as accurate as possible. HTML also works if you already downloaded it.",
  },
  {
    question: "Do I need to unzip the downloaded file?",
    answer:
      "No. Upload the .zip file directly as you downloaded it. If you already unzipped it, you can also pick the whole extracted folder.",
  },
  {
    question: "Why are some numbers showing 0 in my Wrapped?",
    answer:
      "If you did not include a category like likes, comments or messages when requesting your export from Instagram, or if a file was too large to include, that section will show 0.",
  },
  {
    question: "Can I share my Wrapped without showing my friends' names?",
    answer:
      "Yes. Inside the poster and slide options you can hide other people's names so only your stats and numbers appear.",
  },
  {
    question: "Can I use this on both my phone and laptop?",
    answer:
      "Yes. Everything works on mobile browsers as well as desktop and laptop browsers.",
  },
  {
    question: "Can a username search show my private messages or likes?",
    answer:
      "No. Messages, likes, saved posts and search history are always private. Only your own Instagram download file includes that information.",
  },
];
