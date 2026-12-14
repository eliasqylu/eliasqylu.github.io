// Sample travel records (images intentionally left empty).
// Illustrative entries showing how map footprints, notes, place sequences, and optional widgets work together.
window.TRAVEL_DEMO_RECORDS = [
  {
    id: 'sample-wuxi-autumn',
    kind: 'journal',
    status: 'published',
    codes: ['CHN'],
    start: '2026-10-04',
    end: '2026-10-05',
    title: 'Wuxi — Huishan Ridge & Taihu West',
    titleZh: '无锡 · 惠山山脊与太湖西岸',
    body: 'Two quiet autumn days staying close to home before the semester got busy. Started early along the stone steps behind Huishan Ancient Town while the tea houses were still setting out chairs, then followed the ridge path until the haze over the city cleared.\n\nThe second afternoon was mostly flat walking beside Taihu Lake. Without a camera in hand, the things that stayed sharpest were small shifts in sound: cicadas thinning out near the pine trees, ferry horns across the water, and dry leaves scraping against gravel.',
    bodyZh: '开学真正忙起来之前，在离学校不远的地方走了两天。第一天清晨从惠山古镇后的石阶上山，茶馆刚摆出竹椅，一路顺着山脊走到雾气慢慢散开。\n\n第二天下午沿着太湖西岸平路慢走。没怎么举着手机拍，反而记住了很多声音的细节：松林边渐渐稀落的蝉鸣、湖对岸隐约传来的汽笛，以及风吹过碎石路上的干叶子。',
    photos: [],
    places: [
      { lat: 31.5806, lng: 120.2683, label: 'Huishan Ancient Town', labelZh: '惠山古镇', at: '2026-10-04T07:40:00+08:00' },
      { lat: 31.5724, lng: 120.2512, label: 'Toumao Peak Ridge', labelZh: '头茅峰山脊', at: '2026-10-04T10:15:00+08:00' },
      { lat: 31.5218, lng: 120.2236, label: 'Taihu West Boardwalk', labelZh: '太湖西岸步道', at: '2026-10-05T15:30:00+08:00' }
    ],
    widgets: {
      route: { enabled: true },
      sleep: {
        enabled: true,
        nights: [
          {
            date: '2026-10-04',
            place: 'Binhu District, Wuxi',
            placeZh: '无锡 · 滨湖区',
            hours: 7.6,
            quality: 'Restful',
            qualityZh: '睡眠安稳',
            location: { lat: 31.5315, lng: 120.2672 }
          }
        ]
      },
      heartRate: { enabled: true, average: 79, min: 52, max: 138 },
      steps: {
        enabled: true,
        days: [
          { date: '2026-10-04', count: 18420 },
          { date: '2026-10-05', count: 13650 }
        ]
      }
    }
  },
  {
    id: 'sample-chongqing-return',
    kind: 'journal',
    status: 'published',
    codes: ['CHN'],
    start: '2026-06-18',
    end: '2026-06-21',
    title: 'Chongqing — Back Through Old Steps',
    titleZh: '重庆 · 重走山城梯坎',
    body: 'Returned to Chongqing for a few humid June days and spent most of them walking between Huangjueping and the riverfront slopes in Yuzhong.\n\nEvery time I come back after living on flat ground, the vertical geometry of the city feels immediately physical again—entrances on the ninth floor, staircases cutting straight under expressways, and narrow passages where you hear footsteps long before you see anyone turning the corner.',
    bodyZh: '六月潮湿的几天回到重庆，大部分时间都在黄桷坪和渝中的坡坎之间步行。\n\n在平原住久了再回来，这座城市的立体结构会重新变得很具身——九楼出门就是马路，高架桥下斜切过去的石梯，还有转角前先听见脚步声、很久才看见人的窄巷。',
    photos: [],
    places: [
      { lat: 29.4932, lng: 106.5446, label: 'Huangjueping', labelZh: '黄桷坪', at: '2026-06-18T16:00:00+08:00' },
      { lat: 29.5528, lng: 106.5653, label: 'Shibati Slope', labelZh: '十八梯坡道', at: '2026-06-19T11:20:00+08:00' },
      { lat: 29.5637, lng: 106.5844, label: 'Chaotianmen Riverfront', labelZh: '朝天门江岸', at: '2026-06-20T18:45:00+08:00' }
    ],
    widgets: {
      route: { enabled: true },
      steps: {
        enabled: true,
        days: [
          { date: '2026-06-18', count: 11280 },
          { date: '2026-06-19', count: 16940 },
          { date: '2026-06-20', count: 15110 }
        ]
      }
    }
  },
  {
    id: 'sample-kyoto-rain',
    kind: 'journal',
    status: 'published',
    codes: ['JPN'],
    start: '2026-05-12',
    end: '2026-05-15',
    title: 'Kyoto — Rain Along the Kamo River',
    titleZh: '京都 · 鸭川雨季漫步',
    body: 'Sample layout entry showing how a short multi-day note pairs with optional place coordinates and activity summaries. Light rain lasted through the first morning, slowing the walk along the Philosopher’s Path and keeping the side streets around Demachiyanagi nearly empty.\n\nAll coordinates and metrics here are illustrative sample values rather than personal measurements.',
    bodyZh: '这是一条用于演示模块化阅读排版的示例记录，展示短篇游记如何与地点连线、住宿睡眠、心率及步数侧栏配合。清晨的细雨一直下到午后，哲学之道和出町柳一带的背街格外安静。\n\n本条记录中的坐标与生理活动数值均为排版示意数据，不代表真实测量结果。',
    photos: [],
    places: [
      { lat: 35.0268, lng: 135.7955, label: 'Philosopher’s Path', labelZh: '哲学之道', at: '2026-05-12T09:30:00+09:00' },
      { lat: 35.0297, lng: 135.7724, label: 'Demachiyanagi Delta', labelZh: '出町柳鸭川三角洲', at: '2026-05-13T16:10:00+09:00' },
      { lat: 35.0037, lng: 135.7785, label: 'Higashiyama Backstreets', labelZh: '东山背街', at: '2026-05-14T11:00:00+09:00' }
    ],
    widgets: {
      route: { enabled: true },
      sleep: {
        enabled: true,
        nights: [
          {
            date: '2026-05-12',
            place: 'Sakyo Ward, Kyoto',
            placeZh: '京都 · 左京区',
            hours: 7.4,
            quality: 'Good',
            qualityZh: '良好',
            location: { lat: 35.0272, lng: 135.7791 }
          },
          {
            date: '2026-05-13',
            place: 'Nakagyo Ward, Kyoto',
            placeZh: '京都 · 中京区',
            hours: 6.9,
            quality: 'Fair',
            qualityZh: '一般',
            location: { lat: 35.0116, lng: 135.7681 }
          }
        ]
      },
      heartRate: { enabled: true, average: 74, min: 53, max: 121 },
      steps: {
        enabled: true,
        days: [
          { date: '2026-05-12', count: 14320 },
          { date: '2026-05-13', count: 17680 },
          { date: '2026-05-14', count: 12890 }
        ]
      }
    }
  },
  {
    id: 'sample-singapore-footprint',
    kind: 'footprint',
    status: 'published',
    codes: ['SGP'],
    start: '2025-11-08',
    end: '2025-11-11',
    title: 'Singapore — Short Visit',
    titleZh: '新加坡 · 短期造访',
    body: '',
    bodyZh: '',
    photos: [],
    widgets: {}
  }
];
