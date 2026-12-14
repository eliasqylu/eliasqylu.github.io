const DETAILS = {
  buddykit: {
    summary: { zh: '把传感器装在日常物件上，让一把琴也能记住每一次练习。', en: 'What if an instrument could remember each practice session? Tiny sensors give everyday objects a memory.' },
    kicker: { zh: '项目 · 2026 · 进行中', en: 'Work · 2026 · In progress' },
    title: { zh: 'BuddyKit', en: 'BuddyKit' },
    body: {
      zh: [
        '给日常物品配上无屏轻量传感模块（振动、加速度、土壤湿度、霍尔）和一个本地优先的 iOS 应用，拍下物品就能生成 16×16 像素伙伴。',
        '硬件端不做日常屏幕与蜂鸣表达，以低存在感和可更换纽扣电池长续航为目标；每个伙伴只记录与自己相关的同步事件，在每日回顾里严格基于真实记录回应，不虚构未发生的事。',
        '目前原生 SwiftUI 手机端原型已跑通，正在继续做实物传感标定与多模块联调。'
      ],
      en: [
        'Turning everyday objects into 16×16 pixel companions with lightweight, screenless sensor modules (vibration, accelerometer, soil moisture, Hall effect) and a local-first iOS app.',
        'The hardware deliberately avoids daily screens and buzzers, aiming for coin-cell battery life. Each companion keeps isolated records synced over BLE and responds in a daily review strictly grounded in recorded events.',
        'The SwiftUI prototype is running locally; currently iterating on real sensor calibration and hardware integration.'
      ]
    },
    tags: {
      zh: ['实体传感', '原生 iOS 原型', '本地优先', '16×16 像素共创'],
      en: ['Hardware Sensing', 'iOS Prototype', 'Local-First', '16×16 Pixel Companion']
    }
  },
  ipa: {
    short: 'IPA',
    summary: { zh: '凭记忆里的几句话，回到漫长录音中的那一刻，放大了听。', en: 'Find a moment in a long recording from a few remembered words, then zoom in to listen.' },
    kicker: { zh: '项目 · 2026 · 探索中', en: 'Work · 2026 · Exploring' },
    title: { zh: '贴身个人记忆助理（IPA）', en: 'In-Situ Personal Memory (IPA)' },
    body: {
      zh: [
        '探索接入 Agent 的「音频放大镜」与贴身个人记忆流程，把挑选、修正和留存的主动权留给人，把时间对齐与环境音频当作可回查的线索，而不是黑盒自动总结。',
        '这条主线串联了此前多个本地实验切片，包括 EV 的端侧声学管线（远场预处理、复合 VAD、说话人识别、YAMNet 环境音分类）以及本地记忆插件的边界实验，后续计划向 Apple Watch 轻量录音入口收束。'
      ],
      en: [
        'Exploring an agent-assisted audio magnifying glass and personal memory workflow where selection, correction, and authorship stay with the person—treating timestamps and audio snippets as searchable clues rather than opaque auto-summaries.',
        'Connects working local slices including EV (far-field preprocessing, composite VAD, speaker recognition, YAMNet sound classification) and personal memory-plugin experiments, moving toward Apple Watch as a lightweight capture entry.'
      ]
    },
    tags: {
      zh: ['可穿戴采集', '本地语音与声纹', 'Agent 交互', '个人记忆边界'],
      en: ['Wearable Capture', 'Audio & Speaker ID', 'Agent Interaction', 'Memory Boundaries']
    },
    link: { url: 'https://github.com/eliasqylu/ev', zh: '查看 EV 语音切片仓库 ↗', en: 'View EV voice slice on GitHub ↗' }
  },
  hap: {
    summary: { zh: '试着用「再干脆一点」这样的日常语言，调整指尖感受到的振动。', en: 'Shape a vibration with everyday words like “a little crisper” while keeping the rest of its character.' },
    kicker: { zh: '项目 · 2026 · 早期原型', en: 'Work · 2026 · Early prototype' },
    title: { zh: 'NL Gen Hap', en: 'NL Gen Hap' },
    body: {
      zh: [
        '面向自然语言振动反馈设计的原型，核心关注局部编辑里的「感受解耦与补偿控制」：通过一层设备无关的中间表示（IR）拆分感受层、结构层与编辑意图，在调整目标手感时尽量守住其他不想变的感受，目前已完成本机波形预览。',
        '在文本提示之外，也在进一步思考把工业设计 CMF 与游戏引擎的 PBR 材质贴图（粗糙度、法线、高度）直接关联到触觉纹理的识别与生成。'
      ],
      en: [
        'A natural-language haptic feedback prototype focused on decoupled local editing: a device-agnostic intermediate representation separates sensation, structure, and edit intent so tuning one target feeling preserves untouched qualities, with local waveform previews.',
        'Beyond text prompts, also exploring how industrial design CMF and game-engine PBR maps (roughness, normal, height) can directly serve as priors for tactile texture synthesis.'
      ]
    },
    tags: {
      zh: ['触觉反馈', '感官中间表示 IR', 'CMF 材质纹理', 'Python'],
      en: ['Haptics', 'Sensory IR', 'CMF Textures', 'Python']
    },
    link: { url: 'https://github.com/eliasqylu/nl-gen-hap', zh: '查看 GitHub 仓库 ↗', en: 'View repository on GitHub ↗' }
  },
  'note-xr-light': {
    kicker: { zh: '思考笔记 · HCC · XR', en: 'Working Note · HCC · XR' },
    title: { zh: '从手机自动亮度到 XR 里的个性化光感知', en: 'From phone auto-brightness to personalized light sensing in XR' },
    body: {
      zh: [
        '人在手机控制中心主动调节自动亮度时，其实是在把「当前环境光下最舒服的亮度」告诉系统，因为每个人对暗适应和刺眼的忍耐度不一样。手机端的平面屏自适应亮度很早就有人做过。',
        '但到了 XR 里，虚拟窗口直接叠在真实窗光、暗走廊或移动车灯上，舒适度就不只取决于整体环境照度，还和局部背景对比度、个体眩光耐受、瞳孔适应以及虚拟层的视觉权重有关。'
      ],
      en: [
        'Whenever someone overrides auto-brightness in Control Center, they are implicitly showing their own comfort curve under that ambient light. On smartphones, adaptive brightness is relatively well studied on a single flat screen.',
        'In XR, virtual windows sit directly over sunlit windows, dark corridors, or moving lights. Comfort depends not just on overall lux, but on local background contrast, glare tolerance, pupil adaptation, and how much visual prominence a virtual layer should claim.'
      ]
    },
    tags: { zh: ['HCC', 'XR 光感知', '个体化适应'], en: ['HCC', 'XR Light Sensing', 'Personalization'] }
  },
  'note-xr-transit': {
    kicker: { zh: '思考笔记 · XR · 社交', en: 'Working Note · XR · Social' },
    title: { zh: '公共交通场景下的 XR 社交误读与窗口变化', en: 'Social misreading and adaptive windows for XR in public transit' },
    body: {
      zh: [
        '在地铁、公交这类人多的地方用 XR，佩戴者眼前是私密界面，旁人看到的却可能是直勾勾的视线或悬空手势，很容易引起被偷拍、被打量之类的社交误读。',
        '如果系统能感知旁人靠近、车厢晃动或视线交汇，XR 窗口能否自动调整大小、距离和透明度，并把大幅度空中手势切到更低调的微动作交互？'
      ],
      en: [
        'Using XR on a subway or bus creates social asymmetry: the wearer sees private content, while nearby passengers only see blank stares or mid-air gestures that are easily misread as staring or recording.',
        'How might spatial windows adapt to nearby presence—shifting scale, anchor distance, or opacity, and stepping down from wide air gestures to subtler micro-inputs?'
      ]
    },
    tags: { zh: ['XR', '公共空间社交', '自适应窗口'], en: ['XR', 'Public Spaces', 'Adaptive Windows'] }
  },
  'note-cmf-hap': {
    kicker: { zh: '思考笔记 · CMF · 触觉', en: 'Working Note · CMF · Haptics' },
    title: { zh: '当游戏引擎的 CMF 材质贴图直接参与触觉纹理生成', en: 'Using game-engine CMF textures as tactile cues for haptic generation' },
    body: {
      zh: [
        '游戏引擎和工业设计里已经用 CMF 和 PBR 贴图（粗糙度、法线、高度、金属度）把表面肌理描述得很细了，但触觉纹理往往还得从零单独调。',
        '如果能直接把材质贴图当作触觉纹理的识别和生成先验，再叠加自然语言局部微调，视觉材质和触觉反馈也许就能接进同一条创作流里。'
      ],
      en: [
        'Game engines and industrial design workflows already encode micro-surface detail in CMF and PBR maps (roughness, normal, height, metalness), yet haptic textures are still authored separately from scratch.',
        'Reading visual material maps as semantic and physical priors, then refining them with natural language, could connect visual appearance and tactile feel in one workflow.'
      ]
    },
    tags: { zh: ['CMF', 'PBR 材质', '触觉纹理'], en: ['CMF', 'PBR Textures', 'Haptics'] }
  },
  'note-ai-redress': {
    kicker: { zh: '思考笔记 · HCC · 用研', en: 'Working Note · HCC · Research' },
    title: { zh: '真实生活里的 AI 普惠：45 岁以上用户与实时维权场景', en: 'Everyday AI accessibility: midlife users (45+) and real-time consumer redress' },
    body: {
      zh: [
        '大多数 AI 演示默认用户是坐在电脑前熟悉提示词的年轻人。观察 45 岁以上中年人平时怎么用 AI，或者普通消费者在紧张的实时维权现场求助 AI，看到的需求完全不一样。',
        'AI 确实降低了法律条款和维权流程的门槛，但人在现场真正卡住的往往是表达时机、信任感、证据整理和情绪负担，这些才是以人为中心的计算最该照顾的地方。'
      ],
      en: [
        'Most AI demos assume calm, tech-savvy desk users. Looking at how adults aged 45+ use AI, or how consumers turn to AI during tense real-time disputes, shows a very different side of knowledge equalization.',
        'Even when AI lowers legal and procedural barriers, people still struggle with timing, trust, evidence framing, and emotional load, which is where human-centered design matters most.'
      ]
    },
    tags: { zh: ['用户研究', 'AI 普惠', '知识平权'], en: ['User Research', 'Everyday AI', 'Accessibility'] }
  }
};
