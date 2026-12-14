import lgsEconomics from './lgs-economics.jpg';
import discordTownSquare from './discord-town-square.jpg';
import analogGrowth from './analog-growth.jpg';
import casualVsCompetitive from './casual-vs-competitive.jpg';
import returningPlayer from './returning-player.jpg';
import newCity from './new-city.jpg';
import narrativeCampaign from './narrative-campaign.jpg';
import expensiveShelf from './expensive-shelf.jpg';
import thatGuy from './that-guy.jpg';
import quietChurn from './quiet-churn.jpg';
import armyDust from './army-dust.jpg';

export type BlogCoverAsset = { src: string; width?: number; height?: number };

export const BlogAssets: Partial<Record<string, BlogCoverAsset>> = {
  lgsEconomics,
  discordTownSquare,
  analogGrowth,
  casualVsCompetitive,
  returningPlayer,
  newCity,
  narrativeCampaign,
  expensiveShelf,
  thatGuy,
  quietChurn,
  armyDust,
};
