export type LandingLocale = "en" | "ro" | "ru"

export const LANDING_LOCALE_STORAGE_KEY = "leadradar.landing.locale"

export const LANDING_LOCALES: {
  code: LandingLocale
  short: string
  label: string
}[] = [
  { code: "en", short: "EN", label: "English" },
  { code: "ro", short: "RO", label: "Română" },
  { code: "ru", short: "RU", label: "Русский" },
]

export function isLandingLocale(value: string | null): value is LandingLocale {
  return value === "en" || value === "ro" || value === "ru"
}

export function readStoredLandingLocale(): LandingLocale {
  try {
    const stored = window.localStorage.getItem(LANDING_LOCALE_STORAGE_KEY)
    return isLandingLocale(stored) ? stored : "en"
  } catch {
    return "en"
  }
}

export function storeLandingLocale(locale: LandingLocale): void {
  try {
    window.localStorage.setItem(LANDING_LOCALE_STORAGE_KEY, locale)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export type SampleLead = {
  company: string
  meta: string
  tier: "Hot" | "Warm" | "Cold"
  score: number
  hook: string
  quote: string
  source: string
  blocker: string
}

export type ServiceTab = {
  id: string
  label: string
  summary: string
  leads: SampleLead[]
}

export type LandingCopy = {
  nav: {
    ariaLabel: string
    product: string
    howItWorks: string
    partners: string
    signIn: string
    getInTouch: string
    languageLabel: string
    openMenu: string
    closeMenu: string
  }
  hero: {
    headlineLine1: string
    headlineLine2: string
    subtitle: string
    seeInAction: string
    getInTouch: string
  }
  partners: {
    heading: string
  }
  product: {
    eyebrow: string
    heading: string
    subtitle: string
    tabsAriaLabel: string
    verbatimLabel: string
    blockerLabel: string
    tiers: Record<SampleLead["tier"], string>
    serviceTabs: ServiceTab[]
  }
  howItWorks: {
    eyebrow: string
    heading: string
    steps: { number: string; title: string; body: string }[]
  }
  trustPillars: { title: string; body: string }[]
  closingCta: {
    headlineLine1: string
    headlineLine2: string
    subtitle: string
    seeInAction: string
    getInTouch: string
  }
  footer: {
    product: string
    howItWorks: string
    partners: string
    productBrief: string
    signIn: string
  }
  demoModal: {
    poweredBy: string
    close: string
    play: string
    pause: string
    mute: string
    unmute: string
    title: string
    description: string
    teamName: string
    teamStatus: string
    haveAccount: string
    signIn: string
    fallbackTitle: string
    fallbackSubtitle: string
    fallbackQuotesBadge: string
    fallbackUnavailable: string
    fallbackPreviewPlaying: string
  }
  contactModal: {
    title: string
    description: string
    close: string
    watchDemoLink: string
    signIn: string
  }
  form: {
    emailLabel: string
    emailPlaceholder: string
    emailInvalid: string
    companyLabel: string
    companyPlaceholder: string
    companyRequired: string
    companyTooLong: string
    submit: string
    submitting: string
    helperNote: string
    rateLimitedError: string
    checkFieldsError: string
    successTitle: string
    successMessage: string
    submitAnother: string
  }
}

export const LANDING_COPY: Record<LandingLocale, LandingCopy> = {
  en: {
    nav: {
      ariaLabel: "Primary",
      product: "Product",
      howItWorks: "How it works",
      partners: "Our partners",
      signIn: "Sign in",
      getInTouch: "Get in touch with us",
      languageLabel: "Language",
      openMenu: "Open menu",
      closeMenu: "Close menu",
    },
    hero: {
      headlineLine1: "Know every account",
      headlineLine2: "before you call",
      subtitle:
        "Public buying signals ranked for your services, with a checkable quote behind every reason.",
      seeInAction: "See it in action",
      getInTouch: "Get in touch with us",
    },
    partners: {
      heading: "Our partners",
    },
    product: {
      eyebrow: "Ranked evidence",
      heading: "Who to contact, why this company, and why now",
      subtitle:
        "Every score is computed by a transparent formula you control, backed by verbatim quotes checked against public sources.",
      tabsAriaLabel: "Sample services",
      verbatimLabel: "Verbatim evidence",
      blockerLabel: "Blocker:",
      tiers: {
        Hot: "Hot",
        Warm: "Warm",
        Cold: "Cold",
      },
      serviceTabs: [
        {
          id: "cloud-security",
          label: "Cloud Security",
          summary:
            "Accounts with public security hiring, audits, or cloud RFPs.",
          leads: [
            {
              company: "Siemens Energy",
              meta: "Munich · Industrial Energy · 98k employees",
              tier: "Hot",
              score: 86,
              hook: "New CISO mandate and public zero-trust rollout across European grid subsidiaries.",
              quote:
                "We are consolidating regional identity and cloud posture controls onto a single zero-trust architecture before Q4.",
              source: "Annual Security Report · 12 days ago",
              blocker: "Existing multi-year IAM contract renewal in Q3",
            },
            {
              company: "DHL Group",
              meta: "Bonn · Global Logistics · 590k employees",
              tier: "Warm",
              score: 69,
              hook: "Accelerated API gateway expansion creates immediate visibility gaps across partner hubs.",
              quote:
                "Fourteen regional freight portals will migrate to unified external APIs over the next two quarters.",
              source: "Engineering Blog · 19 days ago",
              blocker: "Internal platform team prefers co-managed tooling",
            },
          ],
        },
        {
          id: "sd-wan",
          label: "Managed SD-WAN",
          summary: "Multi-site enterprises announcing branch growth or M&A.",
          leads: [
            {
              company: "Maersk Logistics",
              meta: "Copenhagen · Shipping & Warehousing · 100k employees",
              tier: "Hot",
              score: 84,
              hook: "Three newly acquired distribution centers require unified WAN failover before peak season.",
              quote:
                "Connecting acquired inland depots to our core routing fabric is the first milestone of post-merger IT integration.",
              source: "Press Release · 8 days ago",
              blocker: "Regional carrier SLAs vary by country",
            },
            {
              company: "Ahold Delhaize",
              meta: "Zaandam · Retail · 400k employees",
              tier: "Warm",
              score: 64,
              hook: "Store edge refresh expands low-latency connectivity demand across Benelux outlets.",
              quote:
                "Next-generation checkout and cold-chain telemetry demand resilient dual-path connectivity at store level.",
              source: "Investor Day Transcript · 27 days ago",
              blocker: "Phased procurement across local banners",
            },
          ],
        },
        {
          id: "data-ai",
          label: "Data & AI Platforms",
          summary:
            "Organizations moving pilots into governed production workloads.",
          leads: [
            {
              company: "Allianz SE",
              meta: "Munich · Insurance · 157k employees",
              tier: "Hot",
              score: 81,
              hook: "Public EU AI Act governance initiative points to urgent lineage and observability needs.",
              quote:
                "Every customer-facing underwriting model must carry auditable source lineage and deterministic evaluation gates.",
              source: "Sustainability & Risk Filing · 6 days ago",
              blocker: "Strict on-region residency requirements",
            },
            {
              company: "Kuehne+Nagel",
              meta: "Schindellegi · Freight · 81k employees",
              tier: "Cold",
              score: 48,
              hook: "Early data-mesh staffing signals interest, though no immediate platform RFP is public.",
              quote:
                "Regional analytics pods are recruiting domain engineers to standardize shipment forecasting datasets.",
              source: "Careers Page · 31 days ago",
              blocker: "No announced budget owner yet",
            },
          ],
        },
      ],
    },
    howItWorks: {
      eyebrow: "How it works",
      heading: "From raw public noise to a focused call list",
      steps: [
        {
          number: "01",
          title: "Define what you sell",
          body: "Set your services, ideal customer profile, and the public questions that separate urgent buyers from passive researchers.",
        },
        {
          number: "02",
          title: "Verify public evidence",
          body: "LeadRadar gathers signals from filings, news, blogs, and job boards — keeping only quotes verified verbatim against the source text.",
        },
        {
          number: "03",
          title: "Contact hot accounts first",
          body: "A transparent formula ranks every account Hot, Warm, or Cold. Adjust weights and watch the priority list recalculate immediately.",
        },
      ],
    },
    trustPillars: [
      {
        title: "Checkable quotes, zero guesswork",
        body: "Every buying signal links back to its exact published text and date so reps walk into calls with proof they can trust.",
      },
      {
        title: "Deterministic scoring you own",
        body: "No black-box AI scores. Tune fit, intent, and blocker weights per service and explain every ranking in one sentence.",
      },
      {
        title: "Isolated enterprise workspaces",
        body: "Each organization operates inside its own tenant boundary with role-based access — no CRM lock-in or LinkedIn dependency.",
      },
    ],
    closingCta: {
      headlineLine1: "Give your sales team",
      headlineLine2: "a sharper opening line",
      subtitle:
        "Watch a quick product walkthrough or request a dedicated workspace for your organization.",
      seeInAction: "See it in action",
      getInTouch: "Get in touch with us",
    },
    footer: {
      product: "Product",
      howItWorks: "How it works",
      partners: "Our partners",
      productBrief: "Product brief",
      signIn: "Sign in",
    },
    demoModal: {
      poweredBy: "powered by",
      close: "Close",
      play: "Play demo",
      pause: "Pause demo",
      mute: "Mute demo",
      unmute: "Unmute demo",
      title: "LeadRadar Demo",
      description:
        "See how LeadRadar ranks accounts by public buying signals — or request access for your team.",
      teamName: "LeadRadar Team",
      teamStatus: "Available for onboarding",
      haveAccount: "Already have an account?",
      signIn: "Sign in",
      fallbackTitle: "Ranked Accounts",
      fallbackSubtitle: "Service: Cloud Security · Formula v2",
      fallbackQuotesBadge: "24 verified quotes",
      fallbackUnavailable: "Could not load /brag.mp4",
      fallbackPreviewPlaying: "Preview playing · Demo video unavailable",
    },
    contactModal: {
      title: "Get in touch with us",
      description:
        "Tell us about your team and we'll set up your LeadRadar workspace.",
      close: "Close",
      watchDemoLink: "Prefer a quick walkthrough? See it in action",
      signIn: "Sign in",
    },
    form: {
      emailLabel: "Work email",
      emailPlaceholder: "you@company.com",
      emailInvalid: "Enter a valid work email",
      companyLabel: "Company name",
      companyPlaceholder: "Acme Inc.",
      companyRequired: "Enter your company name",
      companyTooLong: "Company name is too long",
      submit: "Get in touch with us",
      submitting: "Sending…",
      helperNote: "We'll reach out within one business day.",
      rateLimitedError:
        "Too many requests right now. Please wait a few minutes and try again.",
      checkFieldsError: "Please check the highlighted fields and try again.",
      successTitle: "Request received",
      successMessage:
        "Registration request received. Our team will be in touch.",
      submitAnother: "Submit another request",
    },
  },
  ro: {
    nav: {
      ariaLabel: "Navigare principală",
      product: "Produs",
      howItWorks: "Cum funcționează",
      partners: "Partenerii noștri",
      signIn: "Autentificare",
      getInTouch: "Contactează-ne",
      languageLabel: "Limbă",
      openMenu: "Deschide meniul",
      closeMenu: "Închide meniul",
    },
    hero: {
      headlineLine1: "Cunoaște fiecare cont",
      headlineLine2: "înainte să suni",
      subtitle:
        "Semnale publice de cumpărare clasificate pentru serviciile tale, cu câte un citat verificabil pentru fiecare motiv.",
      seeInAction: "Vezi în acțiune",
      getInTouch: "Contactează-ne",
    },
    partners: {
      heading: "Partenerii noștri",
    },
    product: {
      eyebrow: "Dovezi clasificate",
      heading: "Pe cine să contactezi, de ce această companie și de ce acum",
      subtitle:
        "Fiecare scor este calculat printr-o formulă transparentă pe care o controlezi, susținută de citate exacte din surse publice.",
      tabsAriaLabel: "Exemple de servicii",
      verbatimLabel: "Citat verificat",
      blockerLabel: "Obstacol:",
      tiers: {
        Hot: "Fierbinte",
        Warm: "Cald",
        Cold: "Rece",
      },
      serviceTabs: [
        {
          id: "cloud-security",
          label: "Securitate Cloud",
          summary:
            "Companii cu angajări publice în securitate, audituri sau licitații cloud.",
          leads: [
            {
              company: "Siemens Energy",
              meta: "München · Energie industrială · 98k angajați",
              tier: "Hot",
              score: 86,
              hook: "Nou mandat CISO și lansare publică zero-trust în filialele energetice europene.",
              quote:
                "Consolidăm controlul identității și postura de securitate cloud pe o singură arhitectură zero-trust înainte de T4.",
              source: "Raport anual de securitate · acum 12 zile",
              blocker: "Contract IAM multianual cu reînnoire în T3",
            },
            {
              company: "DHL Group",
              meta: "Bonn · Logistică globală · 590k angajați",
              tier: "Warm",
              score: 69,
              hook: "Extinderea accelerată a gateway-ului API creează nevoi imediate de vizibilitate în hub-urile partenere.",
              quote:
                "Paisprezece portaluri regionale de marfă vor migra către API-uri externe unificate în următoarele două trimestre.",
              source: "Blog de inginerie · acum 19 zile",
              blocker: "Echipa internă preferă soluții administrate în comun",
            },
          ],
        },
        {
          id: "sd-wan",
          label: "SD-WAN gestionat",
          summary:
            "Companii cu mai multe sedii care anunță extinderi sau fuziuni.",
          leads: [
            {
              company: "Maersk Logistics",
              meta: "Copenhaga · Transport și depozitare · 100k angajați",
              tier: "Hot",
              score: 84,
              hook: "Trei centre de distribuție nou achiziționate necesită failover WAN unificat înainte de sezonul de vârf.",
              quote:
                "Conectarea depozitelor achiziționate la rețeaua noastră centrală de rutare este primul pas al integrării IT post-fuziune.",
              source: "Comunicat de presă · acum 8 zile",
              blocker:
                "SLA-urile operatorilor regionali diferă de la o țară la alta",
            },
            {
              company: "Ahold Delhaize",
              meta: "Zaandam · Retail · 400k angajați",
              tier: "Warm",
              score: 64,
              hook: "Modernizarea magazinelor crește cererea pentru conectivitate cu latență redusă în Benelux.",
              quote:
                "Sistemele de casă de generație nouă și telemetria lanțului frigorific cer conectivitate duală rezilientă în magazine.",
              source: "Prezentare pentru investitori · acum 27 zile",
              blocker: "Achiziții etapizate la nivel de branduri locale",
            },
          ],
        },
        {
          id: "data-ai",
          label: "Platforme Data & AI",
          summary:
            "Organizații care trec de la proiecte pilot la producție guvernată.",
          leads: [
            {
              company: "Allianz SE",
              meta: "München · Asigurări · 157k angajați",
              tier: "Hot",
              score: 81,
              hook: "Inițiativa publică de guvernanță EU AI Act arată nevoi urgente de trasabilitate și observabilitate.",
              quote:
                "Fiecare model de subscriere orientat către clienți trebuie să aibă trasabilitate auditabilă și evaluări deterministe.",
              source: "Raport de risc și sustenabilitate · acum 6 zile",
              blocker: "Cerințe stricte privind rezidența datelor în regiune",
            },
            {
              company: "Kuehne+Nagel",
              meta: "Schindellegi · Freight · 81k angajați",
              tier: "Cold",
              score: 48,
              hook: "Recrutările timpurii pentru data-mesh indică interes, dar încă nu există o licitație publică.",
              quote:
                "Echipele regionale de analiză recrutează ingineri de domeniu pentru standardizarea seturilor de date de prognoză.",
              source: "Pagină cariere · acum 31 zile",
              blocker: "Fără buget sau proprietar confirmat încă",
            },
          ],
        },
      ],
    },
    howItWorks: {
      eyebrow: "Cum funcționează",
      heading: "Din zgomotul public într-o listă clară de apeluri",
      steps: [
        {
          number: "01",
          title: "Definește ce vinzi",
          body: "Configurează serviciile, profilul clientului ideal și întrebările publice care separă cumpărătorii urgenți de cercetătorii pasivi.",
        },
        {
          number: "02",
          title: "Verifică dovezile publice",
          body: "LeadRadar colectează semnale din rapoarte, știri, bloguri și anunțuri de angajare — păstrând doar citate verificate exact.",
        },
        {
          number: "03",
          title: "Contactează întâi conturile fierbinți",
          body: "O formulă transparentă clasifică fiecare cont drept Fierbinte, Cald sau Rece. Ajustează ponderile și vezi recalcularea instantaneu.",
        },
      ],
    },
    trustPillars: [
      {
        title: "Citate verificabile, zero presupuneri",
        body: "Fiecare semnal de cumpărare trimite exact la textul publicat și la data sursei, ca echipa să intre în apeluri cu dovezi clare.",
      },
      {
        title: "Scoring determinist sub controlul tău",
        body: "Fără scoruri AI opace. Reglează ponderile de potrivire, intenție și obstacole per serviciu și explică orice clasament într-o frază.",
      },
      {
        title: "Spații de lucru izolate pentru companii",
        body: "Fiecare organizație lucrează în propriul mediu izolat cu acces pe roluri — fără dependență de CRM sau LinkedIn.",
      },
    ],
    closingCta: {
      headlineLine1: "Oferă echipei tale de vânzări",
      headlineLine2: "o deschidere mai convingătoare",
      subtitle:
        "Urmărește o scurtă demonstrație a produsului sau solicită un spațiu dedicat pentru organizația ta.",
      seeInAction: "Vezi în acțiune",
      getInTouch: "Contactează-ne",
    },
    footer: {
      product: "Produs",
      howItWorks: "Cum funcționează",
      partners: "Partenerii noștri",
      productBrief: "Prezentare produs",
      signIn: "Autentificare",
    },
    demoModal: {
      poweredBy: "susținut de",
      close: "Închide",
      play: "Redă demo",
      pause: "Pune pe pauză",
      mute: "Oprește sunetul",
      unmute: "Pornește sunetul",
      title: "Demo LeadRadar",
      description:
        "Vezi cum LeadRadar clasifică conturile după semnale publice de cumpărare — sau solicită acces pentru echipa ta.",
      teamName: "Echipa LeadRadar",
      teamStatus: "Disponibilă pentru onboarding",
      haveAccount: "Ai deja un cont?",
      signIn: "Autentificare",
      fallbackTitle: "Conturi clasificate",
      fallbackSubtitle: "Serviciu: Securitate Cloud · Formula v2",
      fallbackQuotesBadge: "24 citate verificate",
      fallbackUnavailable: "Nu s-a putut încărca /brag.mp4",
      fallbackPreviewPlaying: "Previzualizare activă · Video indisponibil",
    },
    contactModal: {
      title: "Contactează-ne",
      description:
        "Lasă-ne emailul și compania ta, iar noi îți pregătim spațiul LeadRadar.",
      close: "Închide",
      watchDemoLink: "Preferi un scurt tur? Vezi în acțiune",
      signIn: "Autentificare",
    },
    form: {
      emailLabel: "Email de serviciu",
      emailPlaceholder: "tu@companie.com",
      emailInvalid: "Introdu un email de serviciu valid",
      companyLabel: "Numele companiei",
      companyPlaceholder: "Acme SRL",
      companyRequired: "Introdu numele companiei",
      companyTooLong: "Numele companiei este prea lung",
      submit: "Contactează-ne",
      submitting: "Se trimite…",
      helperNote: "Te contactăm în cel mult o zi lucrătoare.",
      rateLimitedError:
        "Prea multe solicitări acum. Te rugăm să aștepți câteva minute și să încerci din nou.",
      checkFieldsError: "Verifică câmpurile evidențiate și încearcă din nou.",
      successTitle: "Solicitare primită",
      successMessage:
        "Cererea de înregistrare a fost primită. Echipa noastră te va contacta în curând.",
      submitAnother: "Trimite altă solicitare",
    },
  },
  ru: {
    nav: {
      ariaLabel: "Основная навигация",
      product: "Продукт",
      howItWorks: "Как это работает",
      partners: "Наши партнёры",
      signIn: "Войти",
      getInTouch: "Связаться с нами",
      languageLabel: "Язык",
      openMenu: "Открыть меню",
      closeMenu: "Закрыть меню",
    },
    hero: {
      headlineLine1: "Знайте каждый аккаунт",
      headlineLine2: "ещё до первого звонка",
      subtitle:
        "Публичные сигналы спроса с ранжированием под ваши услуги и проверяемой цитатой за каждым выводом.",
      seeInAction: "Посмотреть в деле",
      getInTouch: "Связаться с нами",
    },
    partners: {
      heading: "Наши партнёры",
    },
    product: {
      eyebrow: "Проверенные факты",
      heading: "Кому звонить, почему эта компания и почему именно сейчас",
      subtitle:
        "Каждый балл считается по прозрачной формуле под вашим контролем и подкреплён дословной цитатой из открытых источников.",
      tabsAriaLabel: "Примеры услуг",
      verbatimLabel: "Дословная цитата",
      blockerLabel: "Ограничение:",
      tiers: {
        Hot: "Горячий",
        Warm: "Тёплый",
        Cold: "Холодный",
      },
      serviceTabs: [
        {
          id: "cloud-security",
          label: "Облачная безопасность",
          summary:
            "Компании с наймом в ИБ, аудитами или публичными тендерами на облако.",
          leads: [
            {
              company: "Siemens Energy",
              meta: "Мюнхен · Промышленная энергетика · 98 тыс. сотрудников",
              tier: "Hot",
              score: 86,
              hook: "Новый мандат CISO и публичный переход на zero-trust в европейских дочерних структурах.",
              quote:
                "До четвёртого квартала мы консолидируем управление идентификацией и безопасностью облака в единую архитектуру zero-trust.",
              source: "Годовой отчёт по безопасности · 12 дней назад",
              blocker: "Продление действующего IAM-контракта в 3 квартале",
            },
            {
              company: "DHL Group",
              meta: "Бонн · Глобальная логистика · 590 тыс. сотрудников",
              tier: "Warm",
              score: 69,
              hook: "Ускоренное расширение API-шлюза создаёт пробелы видимости в партнёрских хабах.",
              quote:
                "Четырнадцать региональных порталов грузоперевозок перейдут на единые внешние API в ближайшие два квартала.",
              source: "Инженерный блог · 19 дней назад",
              blocker:
                "Внутренняя платформенная команда предпочитает совместное управление",
            },
          ],
        },
        {
          id: "sd-wan",
          label: "Управляемый SD-WAN",
          summary:
            "Распределённые компании, объявляющие об открытии филиалов или M&A.",
          leads: [
            {
              company: "Maersk Logistics",
              meta: "Копенгаген · Перевозки и склады · 100 тыс. сотрудников",
              tier: "Hot",
              score: 84,
              hook: "Трём новым распределительным центрам нужно единое резервирование WAN до высокого сезона.",
              quote:
                "Подключение приобретённых внутренних складов к нашей опорной сети — первый этап ИТ-интеграции после сделки.",
              source: "Пресс-релиз · 8 дней назад",
              blocker: "Разные SLA региональных операторов по странам",
            },
            {
              company: "Ahold Delhaize",
              meta: "Зандам · Ритейл · 400 тыс. сотрудников",
              tier: "Warm",
              score: 64,
              hook: "Обновление магазинов повышает спрос на каналы с низкой задержкой в странах Бенилюкса.",
              quote:
                "Новые кассовые системы и телеметрия холодовой цепи требуют отказоустойчивого двойного подключения на уровне магазинов.",
              source: "Выступление на Дне инвестора · 27 дней назад",
              blocker: "Поэтапные закупки через локальные бренды",
            },
          ],
        },
        {
          id: "data-ai",
          label: "Платформы Data & AI",
          summary:
            "Организации, переводящие пилоты в управляемый промышленный контур.",
          leads: [
            {
              company: "Allianz SE",
              meta: "Мюнхен · Страхование · 157 тыс. сотрудников",
              tier: "Hot",
              score: 81,
              hook: "Инициатива соответствия EU AI Act указывает на срочную потребность в трассировке и мониторинге.",
              quote:
                "Каждая модель андеррайтинга для клиентов должна иметь проверяемое происхождение данных и детерминированные проверки.",
              source: "Отчёт о рисках и устойчивости · 6 дней назад",
              blocker: "Строгие требования к локализации данных в регионе",
            },
            {
              company: "Kuehne+Nagel",
              meta: "Шинделлеги · Грузоперевозки · 81 тыс. сотрудников",
              tier: "Cold",
              score: 48,
              hook: "Ранний найм в data-mesh говорит об интересе, но открытого тендера пока нет.",
              quote:
                "Региональные команды аналитики набирают профильных инженеров для стандартизации датасетов прогнозирования.",
              source: "Страница вакансий · 31 день назад",
              blocker: "Владелец бюджета пока не объявлен",
            },
          ],
        },
      ],
    },
    howItWorks: {
      eyebrow: "Как это работает",
      heading: "Из информационного шума — в чёткий список для звонков",
      steps: [
        {
          number: "01",
          title: "Задайте, что вы продаёте",
          body: "Опишите свои услуги, портрет идеального клиента и вопросы, которые отличают готовых покупателей от пассивного интереса.",
        },
        {
          number: "02",
          title: "Проверяйте публичные факты",
          body: "LeadRadar собирает сигналы из отчётов, новостей, блогов и вакансий — сохраняя только цитаты, дословно подтверждённые источником.",
        },
        {
          number: "03",
          title: "Начинайте с горячих аккаунтов",
          body: "Прозрачная формула распределяет компании на горячие, тёплые и холодные. Меняйте веса и мгновенно пересчитывайте приоритеты.",
        },
      ],
    },
    trustPillars: [
      {
        title: "Проверяемые цитаты без догадок",
        body: "Каждый сигнал ведёт к точному тексту и дате публикации, чтобы менеджеры выходили на звонок с фактами, которым можно доверять.",
      },
      {
        title: "Детерминированный скоринг под вашим контролем",
        body: "Никаких «чёрных ящиков». Настраивайте веса соответствия, намерения и ограничений для каждой услуги и объясняйте любой рейтинг одной фразой.",
      },
      {
        title: "Изолированные корпоративные пространства",
        body: "Каждая организация работает в собственном контуре с ролевым доступом — без привязки к CRM и зависимости от LinkedIn.",
      },
    ],
    closingCta: {
      headlineLine1: "Дайте отделу продаж",
      headlineLine2: "сильный повод для первого контакта",
      subtitle:
        "Посмотрите короткое демо продукта или запросите отдельное рабочее пространство для вашей команды.",
      seeInAction: "Посмотреть в деле",
      getInTouch: "Связаться с нами",
    },
    footer: {
      product: "Продукт",
      howItWorks: "Как это работает",
      partners: "Наши партнёры",
      productBrief: "О продукте",
      signIn: "Войти",
    },
    demoModal: {
      poweredBy: "на базе",
      close: "Закрыть",
      play: "Смотреть демо",
      pause: "Пауза",
      mute: "Выключить звук",
      unmute: "Включить звук",
      title: "Демо LeadRadar",
      description:
        "Посмотрите, как LeadRadar ранжирует аккаунты по публичным сигналам спроса — или запросите доступ для команды.",
      teamName: "Команда LeadRadar",
      teamStatus: "Готовы к подключению",
      haveAccount: "Уже есть аккаунт?",
      signIn: "Войти",
      fallbackTitle: "Рейтинг аккаунтов",
      fallbackSubtitle: "Услуга: Облачная безопасность · Формула v2",
      fallbackQuotesBadge: "24 проверенные цитаты",
      fallbackUnavailable: "Не удалось загрузить /brag.mp4",
      fallbackPreviewPlaying: "Идёт превью · Видео недоступно",
    },
    contactModal: {
      title: "Связаться с нами",
      description:
        "Оставьте почту и название компании — мы подготовим рабочее пространство LeadRadar.",
      close: "Закрыть",
      watchDemoLink: "Хотите сначала посмотреть? Посмотреть в деле",
      signIn: "Войти",
    },
    form: {
      emailLabel: "Рабочая почта",
      emailPlaceholder: "you@company.com",
      emailInvalid: "Введите корректную рабочую почту",
      companyLabel: "Название компании",
      companyPlaceholder: "Acme Inc.",
      companyRequired: "Введите название компании",
      companyTooLong: "Название компании слишком длинное",
      submit: "Связаться с нами",
      submitting: "Отправка…",
      helperNote: "Ответим в течение одного рабочего дня.",
      rateLimitedError:
        "Слишком много запросов. Подождите пару минут и попробуйте снова.",
      checkFieldsError: "Проверьте выделенные поля и попробуйте снова.",
      successTitle: "Заявка получена",
      successMessage:
        "Мы получили вашу заявку на регистрацию. Наша команда скоро свяжется с вами.",
      submitAnother: "Отправить ещё одну заявку",
    },
  },
}
