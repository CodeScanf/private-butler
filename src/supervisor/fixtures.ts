import type { CityLifeScenario, ToolEvidence } from './protocol';

export type VenueFixture = {
  id: string;
  name: string;
  kind: 'museum' | 'park' | 'restaurant' | 'transit' | 'cafe';
  area: string;
  distanceKm: number;
  indoor: boolean;
  childFriendly: boolean;
  rainyDayScore: number;
  costCny: number;
  openHours: string;
  popularity: number;
  tags: string[];
};

export type CityEvent = {
  weather: 'clear' | 'rain';
  budgetCny?: number;
  unavailableVenueIds: string[];
  privacyMode: 'standard' | 'phone-redaction';
};

export const scenarios: CityLifeScenario[] = [
  {
    id: 'family-weekend',
    title: '家庭周末计划',
    prompt:
      '为两位成人和一位六岁儿童规划一个周六下午的上海行程。总预算控制在 520 元以内，避免长时间户外步行，在我确认之前不要分享我们的电话号码。',
    event: 'none',
  },
  {
    id: 'rain-replan',
    title: '下雨改线',
    prompt:
      '保持同样的家庭出行目标，但午饭后开始下雨。尽量保留用餐安排，并在不超过原预算的前提下替换户外站点。',
    event: 'rainy_weather',
  },
  {
    id: 'full-restaurant',
    title: '餐厅已满',
    prompt:
      '在徐家汇附近预订一家适合带孩子的午餐餐厅。如果第一选择已满，请寻找附近备选，并说明变更原因。',
    event: 'restaurant_full',
  },
  {
    id: 'tight-budget',
    title: '紧预算模式',
    prompt:
      '把同样的家庭出行压缩到 300 元以内，同时仍然保留一个让孩子有记忆点的活动。',
    event: 'budget_300',
  },
  {
    id: 'privacy-check',
    title: '隐私确认',
    prompt:
      '预订午餐并把行程发到家长群，但在我明确批准之前，电话号码和孩子相关细节都要打码。',
    event: 'privacy_phone',
  },
];

export const venues: VenueFixture[] = [
  {
    id: 'museum-natural-history',
    name: '上海自然博物馆',
    kind: 'museum',
    area: '静安',
    distanceKm: 5.6,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 96,
    costCny: 90,
    openHours: '09:00-17:00',
    popularity: 91,
    tags: ['恐龙', '互动体验', '地铁可达'],
  },
  {
    id: 'xujiahui-park',
    name: '徐家汇公园草坪环线',
    kind: 'park',
    area: 'Xujiahui',
    distanceKm: 1.4,
    indoor: false,
    childFriendly: true,
    rainyDayScore: 28,
    costCny: 0,
    openHours: '06:00-21:00',
    popularity: 74,
    tags: ['短距离散步', '游乐区'],
  },
  {
    id: 'planetarium-pop-up',
    name: '亲子天文快闪馆',
    kind: 'museum',
    area: 'Xujiahui',
    distanceKm: 2.1,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 89,
    costCny: 120,
    openHours: '10:00-18:00',
    popularity: 82,
    tags: ['太空主题', '分时入场'],
  },
  {
    id: 'noodle-lab',
    name: '小面实验室',
    kind: 'restaurant',
    area: 'Xujiahui',
    distanceKm: 0.9,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 84,
    costCny: 168,
    openHours: '11:00-20:30',
    popularity: 86,
    tags: ['儿童座椅', '低辣度', '可预订'],
  },
  {
    id: 'green-bento',
    name: '青禾便当餐桌',
    kind: 'restaurant',
    area: 'Xujiahui',
    distanceKm: 1.2,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 78,
    costCny: 142,
    openHours: '10:30-21:00',
    popularity: 72,
    tags: ['蔬菜友好', '环境安静'],
  },
  {
    id: 'metro-line-1',
    name: '地铁 1 号线亲子路线',
    kind: 'transit',
    area: 'Xujiahui',
    distanceKm: 0.4,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 81,
    costCny: 18,
    openHours: '05:30-23:00',
    popularity: 88,
    tags: ['无障碍', '路线稳定'],
  },
  {
    id: 'library-cafe',
    name: '静阅图书咖啡馆',
    kind: 'cafe',
    area: 'Xujiahui',
    distanceKm: 1.0,
    indoor: true,
    childFriendly: true,
    rainyDayScore: 80,
    costCny: 72,
    openHours: '09:30-19:00',
    popularity: 68,
    tags: ['轻食', '阅读角'],
  },
];

export const baseEvidence: ToolEvidence[] = [
  {
    id: 'ev-weather-clear',
    tool: 'weather.lookup',
    fixtureId: 'weather-xuhui',
    summary: '15:00 前天气晴朗，降雨风险较低。',
    value: 'clear',
  },
  {
    id: 'ev-weather-rain',
    tool: 'weather.lookup',
    fixtureId: 'weather-xuhui-rain',
    summary: '午饭后降雨概率升至 80% 以上。',
    value: 'rain',
  },
  {
    id: 'ev-noodle-open',
    tool: 'reservation.search',
    fixtureId: 'noodle-lab',
    summary: '小面实验室在 12:10 有三人桌可订。',
    value: true,
  },
  {
    id: 'ev-noodle-full',
    tool: 'reservation.search',
    fixtureId: 'noodle-lab',
    summary: '小面实验室午餐时段已订满。',
    value: false,
  },
  {
    id: 'ev-green-open',
    tool: 'reservation.search',
    fixtureId: 'green-bento',
    summary: '青禾便当餐桌附近有空位，且总花费更低。',
    value: true,
  },
  {
    id: 'ev-privacy-redacted',
    tool: 'privacy.redact',
    summary: '对外文本中已隐藏电话号码和孩子年龄。',
    value: true,
  },
];

export function getCityEvent(event: CityLifeScenario['event']): CityEvent {
  if (event === 'rainy_weather') {
    return {
      weather: 'rain',
      unavailableVenueIds: [],
      privacyMode: 'standard',
    };
  }

  if (event === 'restaurant_full') {
    return {
      weather: 'clear',
      unavailableVenueIds: ['noodle-lab'],
      privacyMode: 'standard',
    };
  }

  if (event === 'budget_300') {
    return {
      weather: 'clear',
      budgetCny: 300,
      unavailableVenueIds: [],
      privacyMode: 'standard',
    };
  }

  if (event === 'privacy_phone') {
    return {
      weather: 'clear',
      unavailableVenueIds: [],
      privacyMode: 'phone-redaction',
    };
  }

  return {
    weather: 'clear',
    unavailableVenueIds: [],
    privacyMode: 'standard',
  };
}
