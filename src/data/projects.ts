import type { L } from './site';

export type Section = { h: L; p: L[]; code?: { lang: string; text: string } };
export type Project = {
  slug: string;
  title: string;
  category: L;
  period?: L;
  summary: L;
  stack?: string;
  repo?: string;
  image: string;
  image2?: string;
  imageAlt: string;
  caption?: L;
  visual: 'chart' | 'reader' | 'screenshot' | 'phones' | 'terminal' | 'poster';
  links?: { label: string; url: string }[];
  fit?: 'contain';
  color: string;
  featured: boolean;
  sections: Section[];
};

export const projects: Project[] = [
  {
    slug: 'zhigeng',
    title: '知更',
    category: { en: 'AI startup', zh: 'AI 创业项目' },
    period: { en: 'Oct 2026 – present', zh: '2026 年 10 月至今' },
    summary: {
      en: 'An AI personal assistant for PKU students. It reads the course site, school portal and email you authorize, turns them into to-dos and a calendar, and reminds you on WeChat.',
      zh: '北大同学的 AI 个人助理：读取你授权的教学网、学校门户和邮箱，整理成待办和日历，在微信里提醒你。',
    },
    image: '/images/projects/zhigeng-app.jpg',
    imageAlt: 'The 知更 home page: today’s to-dos and the next seven days at a glance.',
    visual: 'screenshot',
    fit: 'contain',
    color: 'mint',
    featured: true,
    links: [
      { label: 'zhigengai.cn', url: 'https://zhigengai.cn' },
      { label: 'Write-up', url: 'https://rocksyc.com/project/zhigeng/' },
    ],
    sections: [
      {
        h: { en: 'The problem', zh: '要解决的问题' },
        p: [
          {
            en: 'A PKU student’s week is spread across the course site, the school portal, email and campus notices, and each existing tool only covers one piece. Homework, exam times and announcements are easy to miss.',
            zh: '北大同学的一周散落在教学网、学校门户、邮箱和各种校内通知里，现有工具各管一段，作业、考试安排和通知很容易漏掉。',
          },
        ],
      },
      {
        h: { en: 'How it works', zh: '产品思路' },
        p: [
          {
            en: 'Each student gets their own assistant, which reads only the accounts they authorize. It lives in WeChat, so there is no new app to install, and it reaches out on its own instead of waiting to be asked.',
            zh: '一人一位助理，只读取同学自己授权的账号。入口在微信，不用下载新的 App；它会主动开口，而不是等你来问。',
          },
        ],
      },
      {
        h: { en: 'Features', zh: '功能' },
        p: [
          {
            en: '<strong>Information, delivered.</strong> New homework, exam schedules and school notices arrive in WeChat with attachments; campus news such as lectures, empty classrooms and shuttle buses is gathered on one page.',
            zh: '<strong>信息直达。</strong>新作业、考试安排和学校通知连同附件推送到微信；讲座、空教室、校车等校内资讯集中在一页。',
          },
          {
            en: '<strong>Time, sorted.</strong> Homework, exams and lectures go into to-dos and a monthly calendar automatically, with a morning brief, a daily summary and a weekly report.',
            zh: '<strong>时间理顺。</strong>作业、考试和讲座自动进入待办和月历，每天有早报和每日摘要，每周有周报。',
          },
          {
            en: '<strong>Looking out for you.</strong> Reminders before exams and presentations, a check-in afterwards, and suggestions when something was missed.',
            zh: '<strong>主动关心。</strong>考试和展示前提醒，结束后问候，错过了事情会给出补救建议。',
          },
        ],
      },
      {
        h: { en: 'My part', zh: '我负责的部分' },
        p: [
          {
            en: 'I work on product development and growth.',
            zh: '我负责产品开发与推广。',
          },
        ],
      },
      {
        h: { en: 'Progress', zh: '进展' },
        p: [
          {
            en: 'Started on 16 October 2026, reached 100 seed users on 24 October, and opened to all PKU students on 6 November. 知更 is a PKU student startup project supported by the PKU AI Innovation Center (AIIC).',
            zh: '2026 年 10 月 16 日启动，10 月 24 日种子用户达到 100 名，11 月 6 日对所有北大同学开放。知更是北京大学学生创业项目，依托北京大学人工智能创新中心（AIIC）。',
          },
        ],
      },
    ],
  },
  {
    slug: 'pkuhub',
    title: 'PKUHub',
    category: { en: 'Campus platform', zh: '校园平台' },
    summary: {
      en: 'A note-sharing platform for PKU students, run by the PLib AI student club, with more than 7,000 users.',
      zh: 'PLib 社团的校内笔记共享平台，用户超过 7000 人。',
    },
    image: '/images/projects/pkuhub.jpg',
    imageAlt: 'The PKUHub home page: course search, the current teaching week, and recently uploaded notes.',
    visual: 'screenshot',
    color: 'pink',
    links: [{ label: 'e.pkuhub.cn', url: 'https://e.pkuhub.cn' }],
    featured: true,
    sections: [
      {
        h: { en: 'About', zh: '简介' },
        p: [
          {
            en: 'PKUHub is where PKU students share course notes and study materials. It is run by PLib, the largest AI student club at Peking University, and has more than 7,000 users.',
            zh: 'PKUHub 是北大同学分享课程笔记和学习资料的平台，由北大最大的 AI 学生社团 PLib 运营，用户超过 7000 人。',
          },
        ],
      },
    ],
  },
  {
    slug: 'overload',
    title: '炉心临界',
    category: { en: 'Browser game', zh: '网页小游戏' },
    period: { en: 'December 2026', zh: '2026 年 12 月' },
    summary: {
      en: 'A push-your-luck game about running the town boiler through ten snowy days. The hotter it burns, the more you score; one degree too many and it blows up.',
      zh: '大雪天，替镇上烧十天锅炉。烧得越热分越高，烧过头就炸。',
    },
    stack: 'JavaScript · Canvas · SVG',
    image: '/images/projects/overload-play.jpg',
    image2: '/images/projects/overload-shop.jpg',
    imageAlt: '炉心临界 during a round: the boiler, its thermometer, and the odds of the next draw.',
    visual: 'phones',
    color: 'sun',
    featured: true,
    links: [{ label: 'wjysite.com/overload', url: 'https://wjysite.com/overload/' }],
    sections: [
      {
        h: { en: 'How to play', zh: '怎么玩' },
        p: [
          {
            en: 'You draw coal at random from a bag of ten pieces, and each piece heats the boiler by 1 to 4 degrees. At 8, 9 and 10 degrees the score is multiplied by 2, 3 and 5. Past 10 degrees the boiler explodes, the round scores nothing, and you lose a life.',
            zh: '袋子里有 10 个煤球，每次随机丢一个进炉子，炉温升 1 到 4 度。烧到 8、9、10 度，得分分别乘 2、3、5；超过 10 度就炸炉，这一炉白烧，还要丢一条命。',
          },
          {
            en: 'After every draw you choose: bank the heat, or try one more. Each day has a target to meet. Last all ten days before your lives run out and you win.',
            zh: '每丢完一个都要选：收工，还是再来一个？每天有一个目标分要烧够。在命丢光之前撑过十天，就赢了。',
          },
        ],
      },
      {
        h: { en: 'Building the bag', zh: '越玩越不一样' },
        p: [
          {
            en: 'Between days, your pay goes to the general store. There are 14 special items, such as ice that cools the boiler and a match that doubles the next draw, and 10 upgrades for the boiler itself. You can also pay to burn pieces you no longer want.',
            zh: '每天挣的钱可以去杂货铺花：14 种道具，比如能降温的冰块、让下一个翻倍的火柴；还有 10 种给锅炉加装的配件。不想要的煤球，也能花钱烧掉。',
          },
          {
            en: 'The days differ too: some start with a warm boiler, some sneak petrol cans into the bag, and some lower the point at which it explodes. Beyond the first run there are 6 stoves to unlock and 4 difficulty levels.',
            zh: '每天的情况也不一样：有时开局炉子就是热的，有时袋里混进了汽油桶，有时炉壁裂了，更容易炸。另外还有 6 种炉子和 4 档难度。',
          },
        ],
      },
      {
        h: { en: 'Implementation', zh: '实现' },
        p: [
          {
            en: 'The game is plain JavaScript and Canvas with hand-written SVG art, and no framework. All the rules are pure functions kept apart from the visuals, so a script can play many games by itself to check the difficulty.',
            zh: '原生 JavaScript 加 Canvas，图是手写的 SVG，没有用框架。规则全部写成纯函数，和画面分开，所以可以让脚本自己玩很多局，用来调难度。',
          },
        ],
      },
    ],
  },
  {
    slug: 'yangmao',
    title: '薅羊毛',
    category: { en: 'Browser game', zh: '网页小游戏' },
    period: { en: 'December 2026', zh: '2026 年 12 月' },
    summary: {
      en: 'Draw a loop around the sheep and shear them all at once. The more you catch in one loop, the more each is worth, as long as there is no wolf inside.',
      zh: '手指画个圈，圈住的羊当场薅秃。一圈里羊越多越值钱，别把狼圈进去。',
    },
    stack: 'JavaScript · Canvas',
    image: '/images/projects/yangmao-play.jpg',
    image2: '/images/projects/yangmao-home.jpg',
    imageAlt: '薅羊毛 during a round on the snowy pasture: a red rope drawn around a group of sheep.',
    visual: 'phones',
    color: 'mint',
    featured: true,
    links: [{ label: 'wjysite.com/yangmao', url: 'https://wjysite.com/yangmao/' }],
    sections: [
      {
        h: { en: 'How to play', zh: '怎么玩' },
        p: [
          {
            en: 'Draw a loop with one finger. Every sheep inside is shorn on the spot, and each one is worth more when the loop holds more of them. Catch a wolf and the loop is wasted. Each day has a quota of wool to hand in.',
            zh: '用一根手指画圈，圈住的羊当场薅秃，一圈里羊越多，每只越值钱。圈进一只狼，这圈就白干。每天有一个要交的斤数。',
          },
          {
            en: 'After each day you pick a coupon that changes how the rest of the run scores. Coupons are gone when the run ends.',
            zh: '每天收工挑一张优惠券，后面几天的算法就跟着变。一局打完，券就清空。',
          },
        ],
      },
      {
        h: { en: 'Pastures and difficulty', zh: '牧场和难度' },
        p: [
          {
            en: 'There are five pastures, each with its own rule: a river that snaps the rope, snow the sheep slide on, a night lit only around your finger, and wind that blows the flock to one side. Each has four difficulty levels. A run is won after 8 or 10 days, and you can stop there or keep going.',
            zh: '一共五个牧场，各有各的规矩：河滩的水会弄断绳子，雪坡上羊停不住脚，半夜只有手指边上有光，风口的风会把羊吹到一边。每个牧场有四档难度。撑过 8 天或 10 天就算过关，可以收工，也可以接着薅。',
          },
          {
            en: 'The length of a run and the daily quotas were set by letting scripted players of different skill play many runs and comparing how often they won.',
            zh: '一局打几天、每天要交多少，是让几种水平的脚本自己玩很多局，对比通关率以后定的。',
          },
        ],
      },
    ],
  },
  {
    slug: 'readme',
    title: 'README',
    category: { en: 'Research tools', zh: '科研工具' },
    period: { en: 'February–May 2026', zh: '2026 年 2–5 月' },
    summary: {
      en: 'An AI paper reader for translating, discussing, and annotating research papers, with contextual figure explanations and related-work search.',
      zh: '一个 AI 论文阅读器：翻译、讨论、批注论文，能结合上下文解释图表，还能检索相关工作。',
    },
    image: '/images/projects/readme-home.jpg',
    imageAlt: 'The README home page: “论文阅读，为研究者重新设计”, with a citation graph preview.',
    visual: 'screenshot',
    color: 'sky',
    featured: true,
    links: [{ label: 'readmepaper.cn', url: 'https://readmepaper.cn' }],
    sections: [
      {
        h: { en: 'Reading papers with context', zh: '带着上下文读论文' },
        p: [
          {
            en: 'README was a collaborative startup project. I contributed to the product design and development of an AI paper reader that lets users upload a PDF, translate it paragraph by paragraph, ask questions about its contents, and save important material as notes.',
            zh: 'README 是一个合作的创业项目。我参与了这款 AI 论文阅读器的产品设计和开发：用户上传 PDF 后，可以逐段翻译、就内容提问，并把重要内容存成笔记。',
          },
        ],
      },
      {
        h: { en: 'My contribution', zh: '我负责的部分' },
        p: [
          {
            en: 'I focused on figure interpretation and extended search. These features use the surrounding paper context to explain charts and technical concepts, and retrieve related papers and web resources to support further reading.',
            zh: '我主要负责图表解读和扩展检索：结合论文上下文解释图表和技术概念，并检索相关论文和网络资料，方便延伸阅读。',
          },
        ],
      },
    ],
  },
  {
    slug: 'social-copilot',
    title: 'Social Copilot',
    category: { en: 'AI applications', zh: 'AI 应用' },
    summary: {
      en: 'An iOS communication assistant that combines a message, relationship context, and writing preferences to suggest three replies for the user to review and copy.',
      zh: '一款 iOS 沟通助手：结合收到的消息、双方关系和你的写作偏好，给出三条回复建议，由你挑选后复制。',
    },
    stack: 'SwiftUI · Multimodal AI · Speech · Node.js',
    image: '/images/projects/social-replies.png',
    image2: '/images/projects/social-contact.png',
    imageAlt: "Social Copilot's reply suggestions and contact context, shown with fictional demo content.",
    visual: 'phones',
    color: 'pink',
    featured: false,
    sections: [
      {
        h: { en: 'One contact and one message', zh: '一个联系人，一条消息' },
        p: [
          {
            en: 'Social Copilot is a working MVP for drafting replies. The user provides a message, chooses a contact and a communication goal, and receives three suggestions. The app does not access WeChat or SMS conversations or send replies automatically.',
            zh: 'Social Copilot 是一个能用的回复起草 MVP。用户提供一条消息，选好联系人和沟通目标，就能拿到三条建议。应用不会读取微信或短信记录，也不会自动发送回复。',
          },
          {
            en: 'Messages can be typed, pasted, or dictated. Users can also attach a screenshot as visual input to the model. Contact records hold relationship details, notes, and memories maintained by the user. Writing preferences are visible and editable.',
            zh: '消息可以打字、粘贴或语音输入，也可以附上截图给模型看。联系人记录里存着用户自己维护的关系信息、备注和回忆。写作偏好对用户可见，也可以修改。',
          },
        ],
      },
      {
        h: { en: 'Implementation', zh: '实现' },
        p: [
          {
            en: 'The iOS client uses SwiftUI, Speech, and AVFoundation. Local data is stored in protected atomic JSON snapshots, with data migration and failure recovery.',
            zh: 'iOS 客户端用 SwiftUI、Speech 和 AVFoundation。本地数据以受保护的原子 JSON 快照存储，支持数据迁移和故障恢复。',
          },
          {
            en: 'Model requests pass through a Node.js proxy that keeps API keys on the server. The proxy applies request-size limits, timeouts, and rate limits without logging prompts or request bodies. Verification includes iOS unit tests, UI tests, and backend tests.',
            zh: '模型请求经过一个 Node.js 代理，API 密钥只留在服务器上。代理会限制请求大小、超时和频率，并且不记录提示词和请求内容。验证包括 iOS 单元测试、UI 测试和后端测试。',
          },
          {
            en: 'The implemented flow covers selecting a contact, entering a message, generating suggestions, copying a reply, and optionally saving the history.',
            zh: '目前实现的流程是：选择联系人、输入消息、生成建议、复制回复，以及可选地保存历史。',
          },
        ],
      },
    ],
  },
];
