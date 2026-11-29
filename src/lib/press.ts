/**
 * Press coverage of Mountaliq Summit 2026, grouped by story.
 * Headlines are kept in Arabic exactly as published; summaries are our own.
 * To add coverage: add an outlet to an existing story, or a new story.
 */

type L = { en: string; ar: string };

export type PressOutlet = { name: L; url: string };

export type PressStory = {
  id: string;
  dateISO: string;
  date: L;
  headline: string;
  summary: L;
  outlets: PressOutlet[];
};

export const pressStories: PressStory[] = [
  {
    id: "closing",
    dateISO: "2026-11-29",
    date: { en: "29 November 2026", ar: "٢٩ تشرين الثاني ٢٠٢٦" },
    headline: "قمة منطلق تختتم أعمالها لتعزيز مهارات الاقتصاد الرقمي",
    summary: {
      en: "Coverage of the closing day. The Ministry of Digital Economy's Sinan Kamal said training succeeds only when it leads to jobs, income and growing businesses, not certificates. Dr. Oula Al-Farawati opened with \"Mountaliq: from Ghor Al-Safi to the region\" and said the next step is to stay with graduates until they land their first real opportunity through the Mountaliq platform.",
      ar: "تغطية لليوم الختامي. أكد سنان كمال من وزارة الاقتصاد الرقمي والريادة أن نجاح التدريب يقاس بما يحققه المتدربون من فرص عمل ودخل ومشاريع، لا بعدد الشهادات. وافتتحت الدكتورة علا الفرواتي البرنامج بعرض بعنوان \"منطلق: من غور الصافي إلى المنطقة\"، وأكدت أن المرحلة المقبلة هي مرافقة الخريجين حتى أول فرصة حقيقية عبر منصة منطلق.",
    },
    outlets: [
      { name: { en: "Saraha News", ar: "صراحة نيوز" }, url: "https://www.sarahanews.net/1414233-1414233/" },
    ],
  },
  {
    id: "launch",
    dateISO: "2026-11-23",
    date: { en: "23 November 2026", ar: "٢٣ تشرين الثاني ٢٠٢٦" },
    headline: "إطلاق أول قمة تطبيقية في المنطقة لمهارات الاقتصاد الرقمي",
    summary: {
      en: "The Jordan News Agency (Petra) reported the opening of the region's first hands-on summit for digital economy skills, focused on helping young people earn through AI-powered freelancing. Organised by Mixed Sources with the Ministry of Digital Economy and Entrepreneurship, sponsored by Jordan Bromine, with Replit as official technology partner. More than 150 young people from across the governorates trained in Ghor Al-Safi and Amman.",
      ar: "نقلت وكالة الأنباء الأردنية (بترا) انطلاق أول قمة تطبيقية في المنطقة لمهارات الاقتصاد الرقمي، تركّز على تمكين الشباب من الدخل عبر العمل الحر بالذكاء الاصطناعي. نظّمتها شركة مكسد سورسز بالشراكة مع وزارة الاقتصاد الرقمي والريادة، وبرعاية برومين الأردن، وريبليت شريكاً تكنولوجياً رسمياً، وشارك في تدريباتها أكثر من ١٥٠ شاباً وشابة من مختلف المحافظات في غور الصافي وعمّان.",
    },
    outlets: [
      {
        name: { en: "Jordan News Agency (Petra)", ar: "وكالة الأنباء الأردنية (بترا)" },
        url: "https://petra.gov.jo/ar/news/%D8%A5%D8%B7%D9%84%D8%A7%D9%82-%D8%A3%D9%88%D9%84-%D9%82%D9%85%D8%A9-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D9%8A%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D9%86%D8%B7%D9%82%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A",
      },
      {
        name: { en: "Hala News", ar: "هلا أخبار" },
        url: "http://www.hala.jo/2026/11/%D8%A5%D8%B7%D9%84%D8%A7%D9%82-%D8%A3%D9%88%D9%84-%D9%82%D9%85%D8%A9-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D9%8A%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D9%86%D8%B7%D9%82%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1/",
      },
      { name: { en: "Al-Anbat", ar: "الأنباط" }, url: "https://alanbatnews.net/article/486841" },
      { name: { en: "Al-Waqae News", ar: "الوقائع الإخباري" }, url: "https://twaslnews1.twaslnews.com/8184869/" },
      {
        name: { en: "MENAFN Arabic", ar: "مينافن" },
        url: "https://menafn.com/arabic/1112009875/%D8%A7%D9%95%D8%B7%D9%84%D8%A7%D9%82-%D8%A7%D9%94%D9%88%D9%84-%D9%82%D9%85%D8%A9-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D9%8A%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D9%86%D8%B7%D9%82%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A",
      },
    ],
  },
];
