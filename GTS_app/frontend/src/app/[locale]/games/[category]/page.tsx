import { notFound } from 'next/navigation';
import { GamesBoard } from '../GamesBoard';
import { GAME_CATEGORIES, type GameCategory } from '../../../../lib/gameCategory';

export default async function GamesByCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!GAME_CATEGORIES.includes(category as GameCategory)) {
    notFound();
  }
  return <GamesBoard scope="open" category={category as GameCategory} />;
}
