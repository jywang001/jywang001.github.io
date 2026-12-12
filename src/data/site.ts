// All site content lives here. Every user-facing string is bilingual: { en, zh }.
export type L = { en: string; zh: string };

export const profile = {
  name: 'Junyang Wang',
  short: 'Junyang',
  email: 'junyangwang@stu.pku.edu.cn',
  github: 'https://github.com/jywang001',
  githubUser: 'jywang001',
  avatar: '/images/avatar.jpg',
  location: { en: 'Beijing, China', zh: '中国 · 北京' },
  school: { en: 'Peking University', zh: '北京大学' },
  role: { en: 'CS undergrad @ PKU', zh: '北大计算机本科生' },
  description:
    'Junyang Wang is a Computer Science undergraduate at Peking University interested in recursive self-improvement (RSI), with experience in multimodal models, embodied AI, and agent systems.',
};

export const about: L[] = [
  {
    en: 'I am a Computer Science undergraduate at <a href="https://www.pku.edu.cn/">Peking University</a>, expected to graduate in 2028.',
    zh: '我是<a href="https://www.pku.edu.cn/">北京大学</a>计算机专业的本科生，预计 2028 年毕业。',
  },
  {
    en: 'My current research centers on <mark>recursive self-improvement (RSI)</mark>, which I explore with an open focus across agents and models.',
    zh: '我现在的研究重心是<mark>递归自我改进（RSI）</mark>：让智能体和模型学会改进自己，方向上保持开放。',
  },
  {
    en: 'Previously, I worked on multimodal models and embodied intelligence, particularly vision-language-action systems and navigation. My experience spans model post-training, data construction, evaluation, and AI agent development.',
    zh: '在此之前，我做多模态模型和具身智能，主要是视觉-语言-动作（VLA）系统和导航。做过模型后训练、数据构建、评测，也开发过 AI 智能体。',
  },
];

// Short, non-academic intro for the home page (the full research intro lives on /research/).
export const homeIntro: L[] = [
  {
    en: 'I’m an undergraduate in Computer Science at <a href="https://www.pku.edu.cn/">Peking University</a>, graduating in 2028. I’m currently interested in recursive self-improvement (RSI). My earlier work focused on multimodal and embodied AI, including vision-language-action models and navigation.',
    zh: '我是<a href="https://www.pku.edu.cn/">北京大学</a>计算机专业的本科生，2028 年毕业。目前关注递归自我改进（RSI），之前的工作集中在多模态与具身智能，包括视觉-语言-动作模型和导航。',
  },
  {
    en: 'Outside research, I like building apps and small games, and I write my own music.',
    zh: '研究之外，我喜欢做一些应用和小游戏，也会自己写歌。',
  },
];

// Papers shown on the home page (ids from `papers`).
export const homePapers = ['one-scan-is-enough', 'verdict', 'ascribe'];

// Rotating quotes under the name on the home page (always shown in English).
export const quotes: { text: string; by: string }[] = [
  { text: 'Stay hungry, stay foolish.', by: 'Steve Jobs' },
  { text: 'When something is important enough, you do it even if the odds are not in your favor.', by: 'Elon Musk' },
  { text: 'Real artists ship.', by: 'Steve Jobs' },
  { text: 'The best way to predict the future is to invent it.', by: 'Alan Kay' },
  { text: 'What I cannot create, I do not understand.', by: 'Richard Feynman' },
  { text: 'Your time is limited, so don’t waste it living someone else’s life.', by: 'Steve Jobs' },
];


// ---------------------------------------------------------------- papers
export type Paper = {
  id: string;
  title: string;
  authors: string[]; // '*' suffix = equal contribution
  corresponding: string[];
  venue: string;
  status?: L;
  accepted?: boolean;
  area: L;
  areaKey: 'rsi' | 'vla' | 'nav' | 'video';
  year: number;
  links: { label: string; url: string }[];
};

export const me = 'Junyang Wang';

export const papers: Paper[] = [
// Display order: accepted → co-first → current direction → under review.
  {
    id: 'one-scan-is-enough',
    title: 'One Scan is Enough: Demonstration-Free Adaptation for Language-Guided Navigation',
    authors: ['Zhuoyuan Yu*', 'Yuxing Long*', 'Du Wang*', 'Junyang Wang', 'Hongwei Fan', 'Hao Dong'],
    corresponding: ['Hao Dong'],
    venue: 'NeurIPS 2026',
    accepted: true,
    area: { en: 'Vision-language navigation', zh: '视觉语言导航' },
    areaKey: 'nav',
    year: 2026,
    links: [
      { label: 'arXiv', url: 'https://arxiv.org/abs/2610.33794' },
      { label: 'PDF', url: 'https://arxiv.org/pdf/2610.33794' },
      { label: 'Code', url: 'https://github.com/DynamicCast03/one-scan-is-enough' },
      { label: 'Website', url: 'https://one-scan-is-enough.github.io/' },
      { label: 'Data', url: 'https://huggingface.co/datasets/dynamica/one-scan-is-enough-demo-apartment' },
      { label: 'Model', url: 'https://huggingface.co/dynamica/RealNav-Base' },
    ],
  },
  {
    id: 'verdict',
    title: 'VERDICT: Unleashing Cross-Method Complementarity for Spatio-Temporal Video Grounding through Debate',
    authors: ['Tao Shen', 'Minghang Zheng', 'Junyang Wang', 'Jingli Wei', 'Hong-Yi Yang', 'Yang Liu'],
    corresponding: ['Yang Liu'],
    venue: 'AAAI 2027',
    accepted: true,
    area: { en: 'Video grounding', zh: '视频定位' },
    areaKey: 'video',
    year: 2027,
    links: [
      { label: 'Code', url: 'https://github.com/oceanflowlab/VERDICT' },
      { label: 'Website', url: 'https://seto8060.github.io/VERDICT/' },
    ],
  },
  {
    id: 'ascribe',
    title: 'ASCRIBE: Retrospective Responsibility Routing Post-Training for Hierarchical VLA System',
    authors: ['Yuxing Long*', 'Junyang Wang*', 'Bin Cheng', 'Lei Kang', 'Xionghao Wu', 'Ziyan Yu', 'Enjin Zhou', 'Junhan Wang', 'Jiyao Zhang', 'Hao Dong'],
    corresponding: ['Hao Dong'],
    venue: 'CVPR 2027',
    status: { en: 'Under review', zh: '审稿中' },
    area: { en: 'Vision-language-action', zh: '视觉-语言-动作' },
    areaKey: 'vla',
    year: 2026,
    links: [],
  },
  {
    id: 'discoveryrsi',
    title: 'DiscoveryRSI: Recursively Learning to Discover Valuable Hypotheses',
    authors: [
      'Jianyuan Zhong*', 'Chenwei Wu*', 'Zhaochen Yu*', 'Xixian Jiang', 'Jiajun Fan', 'Xuewei Li', 'Hao Xiao',
      'Xilin Dai', 'Junyang Wang', 'Jiaru Zou', 'Zhiqing Cui', 'Boyuan Zheng', 'Jing Xiong', 'Zhen Zhang',
      'Qiang Gao', 'Michael Morley', 'Luis Nakayama', 'Qiang Xu', 'Liyue Shen', 'Tao Gui', 'Leo Anthony Celi',
      'Zhenfei Yin', 'Yingcheng Wu', 'Ling Yang',
    ],
    corresponding: ['Leo Anthony Celi', 'Zhenfei Yin', 'Yingcheng Wu', 'Ling Yang'],
    venue: 'arXiv 2026',
    status: { en: 'Preprint', zh: '预印本' },
    area: { en: 'Recursive self-improvement', zh: '递归自我改进' },
    areaKey: 'rsi',
    year: 2026,
    links: [
      { label: 'arXiv', url: 'https://arxiv.org/abs/2610.23839' },
      { label: 'PDF', url: 'https://arxiv.org/pdf/2610.23839' },
      { label: 'Code', url: 'https://github.com/Gen-Verse/DiscoveryRSI' },
      { label: 'Lab', url: '/steerrsi/' },
    ],
  },
  {
    id: 'event-state',
    title: 'Event-State-Guided Multi-Perspective Boundary Refinement for Training-Free Spatial-Temporal Video Grounding',
    authors: ['Jingli Wei', 'Minghang Zheng', 'Hong-Yi Yang', 'Tao Shen', 'Junyang Wang', 'Yuxin Peng', 'Yang Liu'],
    corresponding: ['Yang Liu'],
    venue: 'CVPR 2027',
    status: { en: 'Under review', zh: '审稿中' },
    area: { en: 'Video grounding', zh: '视频定位' },
    areaKey: 'video',
    year: 2026,
    links: [],
  },
  {
    id: 'dualfuture',
    title: 'DualFuture: Event-Triggered Dual-Future Residual Correction for Vision-Language-Action Policy',
    authors: ['Yuxing Long*', 'Ziyan Yu*', 'Bin Cheng*', 'Junyang Wang', 'Lei Kang', 'Hao Dong'],
    corresponding: ['Hao Dong'],
    venue: 'ICLR 2027',
    status: { en: 'Under review', zh: '审稿中' },
    area: { en: 'Vision-language-action', zh: '视觉-语言-动作' },
    areaKey: 'vla',
    year: 2026,
    links: [],
  },
];

export const paperFilters: { key: string; label: L }[] = [
  { key: 'all', label: { en: 'All', zh: '全部' } },
  { key: 'rsi', label: { en: 'Self-improvement', zh: '自我改进' } },
  { key: 'vla', label: { en: 'VLA', zh: 'VLA' } },
  { key: 'nav', label: { en: 'Navigation', zh: '导航' } },
  { key: 'video', label: { en: 'Video', zh: '视频' } },
];

// ---------------------------------------------------------------- experience
export type Exp = {
  kind: 'research' | 'industry';
  org: L;
  role?: L; // leave out until known
  period: string;
  advisor?: L;
  desc?: L;
  color: string;
};

// Newest first (by start date).
export const experience: Exp[] = [
  {
    kind: 'research',
    org: { en: 'AI Innovation Center (AIIC), PKU', zh: '北京大学人工智能创新中心' },
    role: { en: 'AI startup projects', zh: 'AI 创业项目' },
    period: 'Aug 2026 — Present',
    desc: {
      en: 'Working on AI startup projects, mainly 知更, an AI personal assistant for PKU students.',
      zh: '做 AI 创业项目，以知更（北大同学的 AI 个人助理）为主。',
    },
    color: 'lilac',
  },
  {
    kind: 'industry',
    org: { en: 'JD Technology', zh: '京东科技' },
    role: { en: 'Embodied AI Algorithm Engineering Intern', zh: '具身智能算法工程实习生' },
    period: 'Jul 2026 — Dec 2026',
    desc: {
      en: 'Worked on long-horizon task data, chain-of-thought synthesis, distributed SFT/RL post-training with Qwen-VL models, evaluation, and failure analysis.',
      zh: '负责长程任务数据、思维链合成、基于 Qwen-VL 的分布式 SFT/RL 后训练，以及评测和失败分析。',
    },
    color: 'coral',
  },
  {
    kind: 'research',
    org: { en: 'Wangxuan Institute of Computer Technology, PKU', zh: '北京大学王选计算机研究所' },
    role: { en: 'Research Rotation', zh: '科研轮转' },
    period: 'Mar 2026 — Jun 2026',
    advisor: { en: 'Yang Liu', zh: '刘洋' },
    desc: {
      en: 'Research on spatio-temporal video grounding through multi-agent debate.',
      zh: '研究用多智能体辩论做时空视频定位。',
    },
    color: 'sky',
  },
  {
    kind: 'research',
    org: { en: 'Center on Frontiers of Computing Studies, PKU', zh: '北京大学前沿计算研究中心' },
    role: { en: 'Undergraduate Research Assistant', zh: '本科生科研助理' },
    period: 'Dec 2025 — Sep 2026',
    advisor: { en: 'Hao Dong', zh: '董豪' },
    desc: {
      en: 'Research on post-training for vision-language-action systems and language-guided navigation.',
      zh: '研究视觉-语言-动作系统和语言引导导航的后训练。',
    },
    color: 'mint',
  },
  {
    kind: 'industry',
    org: { en: 'Ubiquant Innovation', zh: '九坤创新' },
    role: { en: 'AI Agent Engineering Intern', zh: 'AI 智能体工程实习生' },
    period: 'Nov 2025 — Mar 2026',
    desc: {
      en: 'Contributed to Framía and One, building capabilities for content understanding, page generation, visual layout, research, and complex office tasks.',
      zh: '参与 Framía 和 One 的开发，负责内容理解、页面生成、视觉排版、调研和复杂办公任务等能力。',
    },
    color: 'sun',
  },
];

export const education = {
  org: { en: 'Peking University', zh: '北京大学' },
  role: { en: 'B.S. in Computer Science and Technology', zh: '计算机科学与技术 · 理学学士' },
  period: 'Sep 2024 — Jul 2028 (expected)',
};

export const community = {
  org: 'PLib',
  role: { en: 'Core Organizer', zh: '核心组织者' },
  period: 'Aug 2025 — Present',
  paras: [
    {
      en: 'I’m a core organizer of <strong>PLib</strong>, the largest AI student club at Peking University. We host talks on frontier AI from time to time.',
      zh: '我是 <strong>PLib</strong> 的核心组织者。PLib 是北大最大的 AI 学生社团，会不定期组织 AI 前沿讲座。',
    },
    {
      en: 'PLib also runs <strong>PKUHub</strong>, a note-sharing platform for PKU students with more than <strong>7,000 users</strong>.',
      zh: 'PLib 还运营校内笔记共享平台 <strong>PKUHub</strong>，用户超过 <strong>7000</strong> 人。',
    },
  ] as L[],
};

export const skills: { k: L; v: string }[] = [
  { k: { en: 'Training & evaluation', zh: '训练与评测' }, v: 'Python, PyTorch, VLM/VLA SFT, GRPO/RL, reward design, model evaluation' },
  { k: { en: 'Data & applications', zh: '数据与应用' }, v: 'Multimodal data cleaning, data synthesis, RAG, agent workflows' },
];
