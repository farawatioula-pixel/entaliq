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
    headline: "اختتام القمة العربية لمهارات الاقتصاد الرقمي «منطلق»",
    summary: {
      en: "The Jordan News Agency (Petra) reported the close of the summit. The Ministry of Digital Economy's Sinan Kamal said training succeeds only when it leads to jobs, income and growing businesses, not certificates. Dr. Oula Al-Farawati opened with \"Mountaliq: from Ghor Al-Safi to the region\" and said the next step is to stay with graduates until they land their first real opportunity through the Mountaliq platform.",
      ar: "نقلت وكالة الأنباء الأردنية (بترا) اختتام القمة. وأكد سنان كمال من وزارة الاقتصاد الرقمي والريادة أن نجاح التدريب يقاس بما يحققه المتدربون من فرص عمل ودخل ومشاريع، لا بعدد الشهادات. وافتتحت الدكتورة علا الفرواتي البرنامج بعرض بعنوان \"منطلق: من غور الصافي إلى المنطقة\"، وأكدت أن المرحلة المقبلة هي مرافقة الخريجين حتى أول فرصة حقيقية عبر منصة منطلق.",
    },
    outlets: [
      { name: { en: "Jordan News Agency (Petra)", ar: "وكالة الأنباء الأردنية (بترا)" }, url: "https://petra.gov.jo/ar/news/%C2%A0%D8%A7%D8%AE%D8%AA%D8%AA%D8%A7%D9%85-%D8%A7%D9%84%D9%82%D9%85%D8%A9-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A-%D9%85%D9%86%D8%B7%D9%84%D9%82-2" },
      { name: { en: "Hala News", ar: "هلا أخبار" }, url: "https://www.hala.jo/2026/11/%D8%A7%D8%AE%D8%AA%D8%AA%D8%A7%D9%85-%D8%A7%D9%84%D9%82%D9%85%D8%A9-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7/" },
      { name: { en: "Saraha News", ar: "صراحة نيوز" }, url: "https://www.sarahanews.net/1414233-1414233/" },
      { name: { en: "Akhbarna", ar: "أخبارنا" }, url: "https://akhbarna.net/article/378322" },
      { name: { en: "Nabd", ar: "نبض" }, url: "https://nabd.ws/h/181502625-91a56a/?hf=2" },
      { name: { en: "Facebook", ar: "فيسبوك" }, url: "https://www.facebook.com/61553433183533/posts/-%D8%A3%D8%AE%D8%AA%D8%AA%D9%85%D8%AA-%D8%A7%D9%84%D9%8A%D9%88%D9%85-%D8%A7%D9%84%D8%A3%D8%AD%D8%AF-%D8%A3%D8%B9%D9%85%D8%A7%D9%84-%D9%82%D9%85%D8%A9-%D9%85%D9%86%D8%B7%D9%84%D9%82-%D8%A7%D9%84%D9%82%D9%85%D8%A9-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A5%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A-%D8%A7%D9%84%D8%AA%D9%8A-%D8%AA/122304294620114439/" },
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
        url: "https://www.hala.jo/2026/11/%D8%A5%D8%B7%D9%84%D8%A7%D9%82-%D8%A3%D9%88%D9%84-%D9%82%D9%85%D8%A9-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D9%8A%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D9%86%D8%B7%D9%82%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1/",
      },
      {
        name: { en: "The Jordan Times (English)", ar: "جوردان تايمز (بالإنجليزية)" },
        url: "https://jordantimes.com/news/local/mountaliq-launches-regions-first-practical-summit-for-digital-economy-skills",
      },
      { name: { en: "Al-Anbat", ar: "الأنباط" }, url: "https://alanbatnews.net/article/486841" },
      { name: { en: "Al-Waqae News", ar: "الوقائع الإخباري" }, url: "https://twaslnews1.twaslnews.com/8184869/" },
      {
        name: { en: "MENAFN Arabic", ar: "مينافن" },
        url: "https://menafn.com/arabic/1112009875/%D8%A7%D9%95%D8%B7%D9%84%D8%A7%D9%82-%D8%A7%D9%94%D9%88%D9%84-%D9%82%D9%85%D8%A9-%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%D9%8A%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D9%86%D8%B7%D9%82%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A",
      },
      { name: { en: "Facebook", ar: "فيسبوك" }, url: "https://www.facebook.com/61553433183533/posts/%D8%A8%D8%AF%D8%A3%D8%AA-%D9%81%D9%8A-%D8%B9%D9%85%D8%A7%D9%86-%D8%A7%D9%84%D9%8A%D9%88%D9%85-%D8%A7%D9%84%D8%A5%D8%AB%D9%86%D9%8A%D9%86-%D9%81%D8%B9%D8%A7%D9%84%D9%8A%D8%A7%D8%AA-%D8%A7%D9%84%D9%82%D9%85%D8%A9-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-%D9%84%D9%85%D9%87%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%A5%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A-%D9%85%D9%86%D8%B7%D9%84%D9%82/122303086574114439/" },
    ],
  },
];
