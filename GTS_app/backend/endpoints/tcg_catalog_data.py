import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
import requests

_OPTCG_CACHE: dict = {"ts": 0.0, "cards": []}
_FAB_CACHE: dict = {"ts": 0.0, "cards": []}
_PKMN_DETAIL_CACHE: dict[str, dict] = {}

TCG_DATA_SOURCES = [
    {
        "id": "scryfall",
        "system": "Magic: The Gathering",
        "provider": "Scryfall REST API",
        "endpoint": "https://api.scryfall.com/cards/search",
        "docs_url": "https://scryfall.com/docs/api",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "ygoprodeck",
        "system": "Yu-Gi-Oh!",
        "provider": "YGOPRODeck API v7",
        "endpoint": "https://db.ygoprodeck.com/api/v7/cardinfo.php",
        "docs_url": "https://ygoprodeck.com/api-guide/",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "tcgdex",
        "system": "Pokémon TCG",
        "provider": "TCGdex Open API v2",
        "endpoint": "https://api.tcgdex.net/v2/en/cards",
        "docs_url": "https://tcgdex.dev/",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "optcg",
        "system": "One Piece Card Game",
        "provider": "OPTCG Community API",
        "endpoint": "https://optcgapi.com/api/allSetCards/",
        "docs_url": "https://optcgapi.com/",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "lorcast",
        "system": "Lorcana",
        "provider": "Lorcast API v0",
        "endpoint": "https://api.lorcast.com/v0/cards/search",
        "docs_url": "https://lorcast.com/docs/api",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "fabcube",
        "system": "Flesh and Blood",
        "provider": "The Fab Cube Open Dataset",
        "endpoint": "https://the-fab-cube.github.io/flesh-and-blood-cards/json/english/card.json",
        "docs_url": "https://github.com/the-fab-cube/flesh-and-blood-cards",
        "auth_required": False,
        "status": "active",
    },
    {
        "id": "swudb",
        "system": "Star Wars: Unlimited",
        "provider": "SWU-DB Community API",
        "endpoint": "https://api.swu-db.com/cards/search",
        "docs_url": "https://swu-db.com/",
        "auth_required": False,
        "status": "active",
    },
]

CURATED_TCG_CARDS: dict[str, list[dict]] = {
    "Magic: The Gathering": [
        {
            "id": "mtg-atraxa",
            "system": "Magic: The Gathering",
            "name": "Atraxa, Praetors' Voice",
            "type_line": "Legendary Creature — Phyrexian Angel Horror",
            "cost": "{G}{W}{U}{B}",
            "cmc": 4,
            "stats": "4/4 • Flying, Vigilance, Deathtouch, Lifelink",
            "oracle_text": "At the beginning of your end step, proliferate.",
            "set_name": "Commander Anthology",
            "rarity": "Mythic",
            "image_url": "https://api.scryfall.com/cards/named?exact=Atraxa,+Praetors%27+Voice&format=image&version=small",
            "source_name": "Scryfall",
            "colors": ["W", "U", "B", "G"],
            "deck_zone_hint": "commander",
            "banlist": {"commander": "legal", "standard": "not_legal", "modern": "not_legal", "pioneer": "not_legal"},
        },
        {
            "id": "mtg-sol-ring",
            "system": "Magic: The Gathering",
            "name": "Sol Ring",
            "type_line": "Artifact",
            "cost": "{1}",
            "cmc": 1,
            "stats": "Mana Rock",
            "oracle_text": "{T}: Add {C}{C}.",
            "set_name": "Commander",
            "rarity": "Uncommon",
            "image_url": "https://api.scryfall.com/cards/named?exact=Sol+Ring&format=image&version=small",
            "source_name": "Scryfall",
            "colors": [],
            "deck_zone_hint": "main",
            "banlist": {"commander": "legal", "standard": "not_legal", "modern": "not_legal", "pioneer": "not_legal"},
        },
        {
            "id": "mtg-mana-crypt",
            "system": "Magic: The Gathering",
            "name": "Mana Crypt",
            "type_line": "Artifact",
            "cost": "{0}",
            "cmc": 0,
            "stats": "Fast Mana (Banned in Commander)",
            "oracle_text": "At the beginning of your upkeep, flip a coin. If you lose the flip, Mana Crypt deals 3 damage to you. {T}: Add {C}{C}.",
            "set_name": "Eternal Masters",
            "rarity": "Mythic",
            "image_url": "https://api.scryfall.com/cards/named?exact=Mana+Crypt&format=image&version=small",
            "source_name": "Scryfall",
            "colors": [],
            "deck_zone_hint": "main",
            "banlist": {"commander": "banned", "standard": "not_legal", "modern": "banned", "pioneer": "not_legal"},
        },
        {
            "id": "mtg-lightning-bolt",
            "system": "Magic: The Gathering",
            "name": "Lightning Bolt",
            "type_line": "Instant",
            "cost": "{R}",
            "cmc": 1,
            "stats": "3 Damage",
            "oracle_text": "Lightning Bolt deals 3 damage to any target.",
            "set_name": "Modern Horizons",
            "rarity": "Common",
            "image_url": "https://api.scryfall.com/cards/named?exact=Lightning+Bolt&format=image&version=small",
            "source_name": "Scryfall",
            "colors": ["R"],
            "deck_zone_hint": "main",
            "banlist": {"commander": "legal", "standard": "not_legal", "modern": "legal", "pioneer": "not_legal"},
        },
        {
            "id": "mtg-rhystic-study",
            "system": "Magic: The Gathering",
            "name": "Rhystic Study",
            "type_line": "Enchantment",
            "cost": "{2}{U}",
            "cmc": 3,
            "stats": "Card Draw Tax",
            "oracle_text": "Whenever an opponent casts a spell, you may draw a card unless that player pays {1}.",
            "set_name": "Prophecy",
            "rarity": "Rare",
            "image_url": "https://api.scryfall.com/cards/named?exact=Rhystic+Study&format=image&version=small",
            "source_name": "Scryfall",
            "colors": ["U"],
            "deck_zone_hint": "main",
            "banlist": {"commander": "legal", "standard": "not_legal", "modern": "not_legal", "pioneer": "not_legal"},
        },
        {
            "id": "mtg-island",
            "system": "Magic: The Gathering",
            "name": "Island",
            "type_line": "Basic Land — Island",
            "cost": "",
            "cmc": 0,
            "stats": "Basic Land (Unlimited copies)",
            "oracle_text": "({T}: Add {U}.)",
            "set_name": "Foundations",
            "rarity": "Common",
            "image_url": "https://api.scryfall.com/cards/named?exact=Island&format=image&version=small",
            "source_name": "Scryfall",
            "colors": ["U"],
            "deck_zone_hint": "main",
            "is_unlimited_copies": True,
            "banlist": {"commander": "legal", "standard": "legal", "modern": "legal", "pioneer": "legal"},
        },
    ],
    "Yu-Gi-Oh!": [
        {
            "id": "55144522",
            "system": "Yu-Gi-Oh!",
            "name": "Pot of Greed",
            "type_line": "Normal / Spell Card",
            "card_type": "Spell Card",
            "human_type": "Normal Spell",
            "frame_type": "spell",
            "race": "Normal",
            "attribute": None,
            "level": None,
            "linkval": None,
            "atk": None,
            "def": None,
            "archetype": "Greed",
            "cost": "SPELL",
            "stats": "Forbidden / Banned",
            "oracle_text": "Draw 2 cards.",
            "set_name": "Legend of Blue Eyes",
            "rarity": "Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/55144522.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/55144522.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "banned", "ocg": "banned"},
        },
        {
            "id": "23434538",
            "system": "Yu-Gi-Oh!",
            "name": 'Maxx "C"',
            "type_line": "Insect / Effect Monster",
            "card_type": "Effect Monster",
            "human_type": "Effect Monster",
            "frame_type": "effect",
            "race": "Insect",
            "attribute": "EARTH",
            "level": 2,
            "linkval": None,
            "atk": 500,
            "def": 200,
            "archetype": '"C"',
            "cost": "Level 2 • EARTH",
            "stats": "ATK 500 / DEF 200",
            "oracle_text": "During either player's turn: You can send this card from your hand to the GY; this turn, each time your opponent Special Summons a monster(s), immediately draw 1 card.",
            "set_name": "Storm of Ragnarok",
            "rarity": "Secret Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/23434538.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/23434538.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "banned", "ocg": "semi_limited"},
        },
        {
            "id": "24224830",
            "system": "Yu-Gi-Oh!",
            "name": "Called by the Grave",
            "type_line": "Quick-Play / Spell Card",
            "card_type": "Spell Card",
            "human_type": "Quick-Play Spell",
            "frame_type": "spell",
            "race": "Quick-Play",
            "attribute": None,
            "level": None,
            "linkval": None,
            "atk": None,
            "def": None,
            "archetype": None,
            "cost": "SPELL",
            "stats": "Limited (Max 1)",
            "oracle_text": "Target 1 monster in your opponent's GY; banish it, and if you do, until the end of the next turn, its effects are negated.",
            "set_name": "Extreme Force",
            "rarity": "Super Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/24224830.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/24224830.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "limited", "ocg": "semi_limited"},
        },
        {
            "id": "91800273",
            "system": "Yu-Gi-Oh!",
            "name": "Dimension Shifter",
            "type_line": "Spellcaster / Effect Monster",
            "card_type": "Effect Monster",
            "human_type": "Effect Monster",
            "frame_type": "effect",
            "race": "Spellcaster",
            "attribute": "DARK",
            "level": 6,
            "linkval": None,
            "atk": 1200,
            "def": 2200,
            "archetype": None,
            "cost": "Level 6 • DARK",
            "stats": "ATK 1200 / DEF 2200",
            "oracle_text": "If you have no cards in your GY (Quick Effect): You can send this card from your hand to the GY; until the end of the next turn, any card sent to the GY is banished instead.",
            "set_name": "2019 Gold Sarcophagus Tin",
            "rarity": "Prismatic Secret Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/91800273.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/91800273.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "semi_limited", "ocg": "semi_limited"},
        },
        {
            "id": "14558127",
            "system": "Yu-Gi-Oh!",
            "name": "Ash Blossom & Joyous Spring",
            "type_line": "Zombie / Tuner Monster",
            "card_type": "Tuner Monster",
            "human_type": "Tuner Effect Monster",
            "frame_type": "effect",
            "race": "Zombie",
            "attribute": "FIRE",
            "level": 3,
            "linkval": None,
            "atk": 0,
            "def": 1800,
            "archetype": None,
            "cost": "Level 3 • FIRE",
            "stats": "ATK 0 / DEF 1800",
            "oracle_text": "When a card or effect is activated that includes adding a card from the Deck to the hand, Special Summoning from the Deck, or sending a card from the Deck to the GY (Quick Effect): You can discard this card; negate that effect.",
            "set_name": "Maximum Crisis",
            "rarity": "Secret Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/14558127.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/14558127.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "legal", "ocg": "legal"},
        },
        {
            "id": "89631139",
            "system": "Yu-Gi-Oh!",
            "name": "Blue-Eyes White Dragon",
            "type_line": "Dragon / Normal Monster",
            "card_type": "Normal Monster",
            "human_type": "Normal Monster",
            "frame_type": "normal",
            "race": "Dragon",
            "attribute": "LIGHT",
            "level": 8,
            "linkval": None,
            "atk": 3000,
            "def": 2500,
            "archetype": "Blue-Eyes",
            "cost": "Level 8 • LIGHT",
            "stats": "ATK 3000 / DEF 2500",
            "oracle_text": "This legendary dragon is a powerful engine of destruction. Virtually invincible, very few have faced this awesome creature and lived to tell the tale.",
            "set_name": "Legend of Blue Eyes",
            "rarity": "Ultra Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/89631139.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/89631139.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "legal", "ocg": "legal"},
        },
        {
            "id": "86066372",
            "system": "Yu-Gi-Oh!",
            "name": "Accesscode Talker",
            "type_line": "Cyberse / Link Monster",
            "card_type": "Link Monster",
            "human_type": "Link Effect Monster",
            "frame_type": "link",
            "race": "Cyberse",
            "attribute": "DARK",
            "level": None,
            "linkval": 4,
            "atk": 2300,
            "def": None,
            "archetype": "Code Talker",
            "cost": "LINK-4 • DARK",
            "stats": "ATK 2300 / LINK-4",
            "oracle_text": "2+ Effect Monsters. Gains ATK equal to the Link Rating of the Link Monster used as material x 1000. You can banish 1 Link Monster from your field or GY; destroy 1 card your opponent controls.",
            "set_name": "Eternity Code",
            "rarity": "Secret Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/86066372.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/86066372.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "extra",
            "banlist": {"tcg": "legal", "ocg": "legal"},
        },
        {
            "id": "10045474",
            "system": "Yu-Gi-Oh!",
            "name": "Infinite Impermanence",
            "type_line": "Normal / Trap Card",
            "card_type": "Trap Card",
            "human_type": "Normal Trap",
            "frame_type": "trap",
            "race": "Normal",
            "attribute": None,
            "level": None,
            "linkval": None,
            "atk": None,
            "def": None,
            "archetype": None,
            "cost": "TRAP",
            "stats": "Hand Trap / Column Negate",
            "oracle_text": "Target 1 face-up monster your opponent controls; negate its effects (until the end of this turn). If you control no cards, you can activate this card from your hand.",
            "set_name": "Flames of Destruction",
            "rarity": "Secret Rare",
            "image_url": "https://images.ygoprodeck.com/images/cards_small/10045474.jpg",
            "image_url_large": "https://images.ygoprodeck.com/images/cards/10045474.jpg",
            "source_name": "YGOPRODeck",
            "deck_zone_hint": "main",
            "banlist": {"tcg": "legal", "ocg": "legal"},
        },
    ],
    "Pokémon TCG": [
        {
            "id": "pkmn-charizard-ex",
            "system": "Pokémon TCG",
            "name": "Charizard ex",
            "type_line": "Stage 2 Pokémon ex • Darkness Tera",
            "cost": "330 HP",
            "stats": "Burning Darkness 180+ • Weakness Grass ×2",
            "oracle_text": "Ability — Infernal Reign: Search your deck for up to 3 Basic Fire Energy cards and attach them to your Pokémon.",
            "set_name": "Obsidian Flames",
            "rarity": "Double Rare",
            "image_url": "https://assets.tcgdex.net/en/sv/sv03/125/low.webp",
            "source_name": "TCGdex",
            "deck_zone_hint": "main",
            "banlist": {"standard": "legal", "expanded": "legal"},
        },
        {
            "id": "pkmn-fezandipiti-ex",
            "system": "Pokémon TCG",
            "name": "Fezandipiti ex",
            "type_line": "Basic Pokémon ex • Darkness",
            "cost": "210 HP",
            "stats": "Cruel Arrow 100",
            "oracle_text": "Ability — Flip the Script: Once during your turn, if any of your Pokémon were Knocked Out during your opponent's last turn, draw 3 cards.",
            "set_name": "Shrouded Fable",
            "rarity": "Double Rare",
            "image_url": "https://assets.tcgdex.net/en/sv/sv06.5/038/low.webp",
            "source_name": "TCGdex",
            "deck_zone_hint": "main",
            "banlist": {"standard": "legal", "expanded": "legal"},
        },
        {
            "id": "pkmn-prime-catcher",
            "system": "Pokémon TCG",
            "name": "Prime Catcher",
            "type_line": "Trainer — Item • ACE SPEC",
            "cost": "ACE SPEC (Max 1 total)",
            "stats": "Switch Active Pokémon",
            "oracle_text": "Switch in 1 of your opponent's Benched Pokémon to the Active Spot. If you do, switch your Active Pokémon with 1 of your Benched Pokémon.",
            "set_name": "Temporal Forces",
            "rarity": "ACE SPEC Rare",
            "image_url": "https://assets.tcgdex.net/en/sv/sv05/157/low.webp",
            "source_name": "TCGdex",
            "deck_zone_hint": "main",
            "is_ace_spec": True,
            "banlist": {"standard": "legal", "expanded": "legal"},
        },
        {
            "id": "pkmn-basic-fire-energy",
            "system": "Pokémon TCG",
            "name": "Basic Fire Energy",
            "type_line": "Basic Energy — Fire",
            "cost": "Energy",
            "stats": "Basic Energy (Unlimited copies)",
            "oracle_text": "Provides Fire Energy. You may include any number of Basic Energy cards in your deck.",
            "set_name": "Scarlet & Violet",
            "rarity": "Common",
            "image_url": "https://assets.tcgdex.net/en/sv/sv01/257/low.webp",
            "source_name": "TCGdex",
            "deck_zone_hint": "main",
            "is_unlimited_copies": True,
            "banlist": {"standard": "legal", "expanded": "legal"},
        },
    ],
    "One Piece Card Game": [
        {
            "id": "op-luffy-st01",
            "system": "One Piece Card Game",
            "name": "Monkey.D.Luffy (ST01-001)",
            "type_line": "Leader • Red • Straw Hat Crew",
            "cost": "5 Life",
            "stats": "Power 5000 • Strike",
            "oracle_text": "[Activate: Main] [Once Per Turn] Give this Leader or 1 of your Characters up to 1 rested DON!! card.",
            "set_name": "Straw Hat Crew [ST-01]",
            "rarity": "Leader",
            "source_name": "OPTCG API",
            "colors": ["Red"],
            "deck_zone_hint": "leader",
            "banlist": {"constructed": "legal"},
        },
        {
            "id": "op-enel-op05",
            "system": "One Piece Card Game",
            "name": "Enel (OP05-098)",
            "type_line": "Leader • Yellow • Sky Island",
            "cost": "4 Life",
            "stats": "Power 5000 • Special",
            "oracle_text": "[Opponent's Turn] [Once Per Turn] When your Life becomes 0, add 1 card from top of deck to Life, then trash 1 card from hand.",
            "set_name": "Awakening of the New Era [OP-05]",
            "rarity": "Leader",
            "source_name": "OPTCG API",
            "colors": ["Yellow"],
            "deck_zone_hint": "leader",
            "banlist": {"constructed": "legal"},
        },
        {
            "id": "op-sakazuki-op05",
            "system": "One Piece Card Game",
            "name": "Sakazuki (OP05-041)",
            "type_line": "Leader • Blue / Black • Navy",
            "cost": "4 Life",
            "stats": "Power 5000 • Banned Leader",
            "oracle_text": "[Activate: Main] [Once Per Turn] Trash 1 card from hand and draw 1 card.",
            "set_name": "Awakening of the New Era [OP-05]",
            "rarity": "Leader",
            "source_name": "OPTCG API",
            "colors": ["Blue", "Black"],
            "deck_zone_hint": "leader",
            "banlist": {"constructed": "banned"},
        },
        {
            "id": "op-zoro-op01",
            "system": "One Piece Card Game",
            "name": "Roronoa Zoro (OP01-025)",
            "type_line": "Character • Red • Straw Hat Crew",
            "cost": "3 Cost",
            "stats": "Power 5000 • Rush",
            "oracle_text": "[Rush] (This card can attack on the turn in which it is played.)",
            "set_name": "Romance Dawn [OP-01]",
            "rarity": "Super Rare",
            "source_name": "OPTCG API",
            "colors": ["Red"],
            "deck_zone_hint": "main",
            "banlist": {"constructed": "legal"},
        },
        {
            "id": "op-kikunojo-op06",
            "system": "One Piece Card Game",
            "name": "Kikunojo (OP06-104)",
            "type_line": "Character • Yellow • Land of Wano",
            "cost": "4 Cost",
            "stats": "Power 6000",
            "oracle_text": "[On K.O.] If your opponent has 3 or less Life cards, add up to 1 card from the top of your deck to the top of your Life cards.",
            "set_name": "Wings of the Captain [OP-06]",
            "rarity": "Rare",
            "source_name": "OPTCG API",
            "colors": ["Yellow"],
            "deck_zone_hint": "main",
            "banlist": {"constructed": "legal"},
        },
    ],
    "Lorcana": [
        {
            "id": "lor-elsa-spirit",
            "system": "Lorcana",
            "name": "Elsa — Spirit of Winter",
            "type_line": "Floodborn • Hero • Queen • Sorcerer (Amethyst)",
            "cost": "8 Ink (Shift 6)",
            "cmc": 8,
            "stats": "4 STR / 6 WIL • 3 Lore",
            "oracle_text": "DEEP FREEZE: When you play this character, exert up to 2 chosen characters. They can't ready at the start of their next turn.",
            "set_name": "The First Chapter",
            "rarity": "Legendary",
            "source_name": "Lorcast",
            "colors": ["Amethyst"],
            "is_inkable": False,
            "deck_zone_hint": "main",
            "banlist": {"core": "legal"},
        },
        {
            "id": "lor-be-prepared",
            "system": "Lorcana",
            "name": "Be Prepared",
            "type_line": "Action • Song (Ruby)",
            "cost": "7 Ink (Uninkable)",
            "cmc": 7,
            "stats": "Board Wipe Song",
            "oracle_text": "Banish all characters.",
            "set_name": "The First Chapter",
            "rarity": "Rare",
            "source_name": "Lorcast",
            "colors": ["Ruby"],
            "is_inkable": False,
            "deck_zone_hint": "main",
            "banlist": {"core": "legal"},
        },
        {
            "id": "lor-rapunzel-gifted",
            "system": "Lorcana",
            "name": "Rapunzel — Gifted with Healing",
            "type_line": "Storyborn • Hero • Princess (Amber)",
            "cost": "4 Ink (Inkable)",
            "cmc": 4,
            "stats": "1 STR / 5 WIL • 2 Lore",
            "oracle_text": "GLEAM AND GLOW: Remove up to 3 damage from one of your characters. Draw a card for each 1 damage removed this way.",
            "set_name": "The First Chapter",
            "rarity": "Legendary",
            "source_name": "Lorcast",
            "colors": ["Amber"],
            "is_inkable": True,
            "deck_zone_hint": "main",
            "banlist": {"core": "legal"},
        },
        {
            "id": "lor-hiram-flaversham",
            "system": "Lorcana",
            "name": "Hiram Flaversham — Toymaker",
            "type_line": "Storyborn • Inventor (Sapphire)",
            "cost": "4 Ink (Inkable)",
            "cmc": 4,
            "stats": "1 STR / 6 WIL • 1 Lore",
            "oracle_text": "ARTIFICER: When you play this character and whenever he quests, you may banish one of your items to draw 2 cards.",
            "set_name": "Rise of the Floodborn",
            "rarity": "Rare",
            "source_name": "Lorcast",
            "colors": ["Sapphire"],
            "is_inkable": True,
            "deck_zone_hint": "main",
            "banlist": {"core": "banned"},
        },
    ],
    "Flesh and Blood": [
        {
            "id": "fab-kayo",
            "system": "Flesh and Blood",
            "name": "Kayo, Armed and Dangerous",
            "type_line": "Brute Hero",
            "cost": "40 Life • 4 Intellect",
            "stats": "1 Weapon Zone",
            "oracle_text": "Cards you own with 6 or more power have +1 base power while in any zone other than the combat chain.",
            "set_name": "Heavy Hitters",
            "rarity": "Majestic",
            "source_name": "The Fab Cube",
            "deck_zone_hint": "hero",
            "banlist": {"cc": "legal", "blitz": "not_legal"},
        },
        {
            "id": "fab-cnc",
            "system": "Flesh and Blood",
            "name": "Command and Conquer (Red)",
            "type_line": "Generic Action — Attack",
            "cost": "2 Resource • Pitch 1 (Red)",
            "stats": "6 Power • 3 Defense",
            "oracle_text": "Defense reactions can't be played to Command and Conquer's chain link. When this hits a hero, destroy all cards in their arsenal.",
            "set_name": "Arcane Rising",
            "rarity": "Majestic",
            "source_name": "The Fab Cube",
            "deck_zone_hint": "main",
            "banlist": {"cc": "legal", "blitz": "legal"},
        },
        {
            "id": "fab-art-of-war",
            "system": "Flesh and Blood",
            "name": "Art of War (Yellow)",
            "type_line": "Generic Instant",
            "cost": "1 Resource • Pitch 2 (Yellow)",
            "stats": "Banned in Classic Constructed",
            "oracle_text": "Choose 2 modes: Attack actions gain +1 power; Attack actions gain go again; Defend with +1; Banish 1 card to draw 2.",
            "set_name": "Arcane Rising",
            "rarity": "Majestic",
            "source_name": "The Fab Cube",
            "deck_zone_hint": "main",
            "banlist": {"cc": "banned", "blitz": "banned"},
        },
    ],
    "Star Wars: Unlimited": [
        {
            "id": "swu-sabine",
            "system": "Star Wars: Unlimited",
            "name": "Sabine Wren — Galvanized Revolutionary",
            "type_line": "Leader • Aggression / Heroism • Rebel",
            "cost": "Deploy on 4 Resources",
            "stats": "2 Power / 5 HP",
            "oracle_text": "Action [Exhaust]: Deal 1 damage to each base.",
            "set_name": "Spark of Rebellion",
            "rarity": "Common Leader",
            "source_name": "SWU-DB",
            "colors": ["Aggression", "Heroism"],
            "deck_zone_hint": "leader",
            "banlist": {"premier": "legal", "twin_suns": "legal"},
        },
        {
            "id": "swu-boba",
            "system": "Star Wars: Unlimited",
            "name": "Boba Fett — Collecting the Bounty",
            "type_line": "Leader • Cunning / Villainy • Bounty Hunter",
            "cost": "Deploy on 5 Resources",
            "stats": "4 Power / 7 HP (Suspended in Premier)",
            "oracle_text": "When an enemy unit leaves play: You may exhaust this leader. If you do, ready a friendly resource.",
            "set_name": "Spark of Rebellion",
            "rarity": "Rare Leader",
            "source_name": "SWU-DB",
            "colors": ["Cunning", "Villainy"],
            "deck_zone_hint": "leader",
            "banlist": {"premier": "banned", "twin_suns": "legal"},
        },
        {
            "id": "swu-ecl-base",
            "system": "Star Wars: Unlimited",
            "name": "Energy Conversion Lab",
            "type_line": "Base • Command • 25 HP",
            "cost": "Base (25 HP)",
            "stats": "Epic Action: Ambush",
            "oracle_text": "Epic Action: Play a unit that costs 6 or less from your hand. Give it Ambush for this phase.",
            "set_name": "Spark of Rebellion",
            "rarity": "Rare Base",
            "source_name": "SWU-DB",
            "colors": ["Command"],
            "deck_zone_hint": "base",
            "banlist": {"premier": "legal", "twin_suns": "legal"},
        },
        {
            "id": "swu-falcon",
            "system": "Star Wars: Unlimited",
            "name": "Millennium Falcon — Piece of Junk",
            "type_line": "Space Unit • Cunning / Heroism • Transport",
            "cost": "3 Resources",
            "cmc": 3,
            "stats": "3 Power / 4 HP",
            "oracle_text": "This unit enters play ready. When the regroup phase begins, either pay 1 resource or return this unit to its owner's hand.",
            "set_name": "Spark of Rebellion",
            "rarity": "Legendary",
            "source_name": "SWU-DB",
            "colors": ["Cunning", "Heroism"],
            "deck_zone_hint": "main",
            "banlist": {"premier": "legal", "twin_suns": "legal"},
        },
    ],
}


def _map_ygo_ban(raw: str | None) -> str:
    if not raw:
        return "legal"
    low = raw.strip().lower()
    if low in ("banned", "forbidden"):
        return "banned"
    if low == "limited":
        return "limited"
    if low in ("semi-limited", "semi_limited"):
        return "semi_limited"
    return "legal"


def _map_scryfall_legality(raw: str | None) -> str:
    if raw == "legal":
        return "legal"
    if raw == "banned":
        return "banned"
    if raw == "restricted":
        return "limited"
    return "not_legal"


def _normalize_ygo_card(c: dict) -> dict:
    frame = (c.get("frameType") or "").lower()
    ctype = (c.get("type") or "").lower()
    is_extra = any(k in frame or k in ctype for k in ("fusion", "synchro", "xyz", "link"))
    ban_info = c.get("banlist_info") or {}
    imgs = (c.get("card_images") or [{}])[0]
    first_set = (c.get("card_sets") or [{}])[0]
    level_val = c.get("level")
    link_val = c.get("linkval")
    atk_val = c.get("atk")
    def_val = c.get("def")
    attr_val = c.get("attribute")
    race_val = c.get("race")
    human_type = c.get("humanReadableCardType") or c.get("type") or ""

    if link_val is not None:
        cost_str = f"LINK-{link_val}" + (f" • {attr_val}" if attr_val else "")
        stats_str = f"ATK {atk_val if atk_val is not None else '?'} / LINK-{link_val}"
    elif level_val is not None:
        cost_str = f"Level {level_val}" + (f" • {attr_val}" if attr_val else "")
        stats_str = f"ATK {atk_val if atk_val is not None else '?'} / DEF {def_val if def_val is not None else '?'}"
    else:
        cost_str = frame.upper() if frame else ""
        stats_str = human_type

    return {
        "id": str(c.get("id")),
        "system": "Yu-Gi-Oh!",
        "name": c.get("name", ""),
        "type_line": f"{race_val} / {human_type}".strip(" /") if race_val else human_type,
        "card_type": c.get("type") or "",
        "human_type": human_type,
        "frame_type": frame,
        "race": race_val,
        "attribute": attr_val,
        "level": level_val,
        "linkval": link_val,
        "atk": atk_val,
        "def": def_val,
        "archetype": c.get("archetype"),
        "cost": cost_str,
        "stats": stats_str,
        "oracle_text": c.get("desc") or "",
        "set_name": first_set.get("set_name", "OCG/TCG"),
        "rarity": first_set.get("set_rarity", "Standard"),
        "image_url": imgs.get("image_url_small") or imgs.get("image_url"),
        "image_url_large": imgs.get("image_url") or imgs.get("image_url_small"),
        "source_name": "YGOPRODeck Live",
        "is_live": True,
        "deck_zone_hint": "extra" if is_extra else "main",
        "banlist": {
            "tcg": _map_ygo_ban(ban_info.get("ban_tcg")),
            "ocg": _map_ygo_ban(ban_info.get("ban_ocg")),
        },
    }


def _parse_int(val) -> int | None:
    if val is None:
        return None
    s = str(val).strip()
    if s.lstrip("-").isdigit():
        return int(s)
    return None


def _get_optcg_cards(headers: dict) -> list[dict]:
    now = time.time()
    if _OPTCG_CACHE["cards"] and now - _OPTCG_CACHE["ts"] < 3600:
        return _OPTCG_CACHE["cards"]
    try:
        res = requests.get("https://optcgapi.com/api/allSetCards/", headers=headers, timeout=8.0)
        if res.status_code == 200 and isinstance(res.json(), list):
            _OPTCG_CACHE["cards"] = res.json()
            _OPTCG_CACHE["ts"] = now
            return _OPTCG_CACHE["cards"]
    except Exception:
        pass
    return _OPTCG_CACHE["cards"]


def _get_fab_cards(headers: dict) -> list[dict]:
    now = time.time()
    if _FAB_CACHE["cards"] and now - _FAB_CACHE["ts"] < 7200:
        return _FAB_CACHE["cards"]
    try:
        res = requests.get(
            "https://the-fab-cube.github.io/flesh-and-blood-cards/json/english/card.json",
            headers=headers,
            timeout=10.0,
        )
        if res.status_code == 200 and isinstance(res.json(), list):
            _FAB_CACHE["cards"] = res.json()
            _FAB_CACHE["ts"] = now
            return _FAB_CACHE["cards"]
    except Exception:
        pass
    return _FAB_CACHE["cards"]


def _fetch_pkmn_detail(card_id: str, headers: dict) -> dict | None:
    if card_id in _PKMN_DETAIL_CACHE:
        return _PKMN_DETAIL_CACHE[card_id]
    try:
        res = requests.get(
            f"https://api.tcgdex.net/v2/en/cards/{urllib.parse.quote(card_id)}",
            headers=headers,
            timeout=3.0,
        )
        if res.status_code == 200:
            data = res.json()
            _PKMN_DETAIL_CACHE[card_id] = data
            return data
    except Exception:
        pass
    return None


def _extract_mtg_subtype(type_line: str) -> str | None:
    if "—" in type_line:
        right = type_line.split("—", 1)[1].strip()
        parts = [p for p in right.split() if p]
        if parts:
            return parts[0]
    return None


def _normalize_mtg_card(c: dict) -> dict:
    type_line = c.get("type_line", "")
    leg = c.get("legalities") or {}
    is_basic = "Basic Land" in type_line
    faces = c.get("card_faces") or [{}]
    oracle = c.get("oracle_text") or faces[0].get("oracle_text") or ""
    is_cmd = "Legendary Creature" in type_line or "can be your commander" in oracle.lower()
    img_uris = c.get("image_uris") or (faces[0].get("image_uris") or {})
    mana_cost = c.get("mana_cost") or faces[0].get("mana_cost") or ""
    power_val = _parse_int(c.get("power") if c.get("power") is not None else faces[0].get("power"))
    tough_val = _parse_int(c.get("toughness") if c.get("toughness") is not None else faces[0].get("toughness"))
    loyalty = c.get("loyalty") or faces[0].get("loyalty")
    stats = (
        f"{c.get('power')}/{c.get('toughness')}"
        if c.get("power") is not None
        else (f"Loyalty {loyalty}" if loyalty else "")
    )
    frame_type = "default"
    tl_low = type_line.lower()
    if "creature" in tl_low:
        frame_type = "effect"
    elif "instant" in tl_low or "sorcery" in tl_low:
        frame_type = "spell"
    elif "enchantment" in tl_low:
        frame_type = "fusion"
    elif "artifact" in tl_low:
        frame_type = "synchro"
    elif "planeswalker" in tl_low:
        frame_type = "trap"
    elif "land" in tl_low:
        frame_type = "normal"

    return {
        "id": str(c.get("id")),
        "system": "Magic: The Gathering",
        "name": c.get("name", ""),
        "type_line": type_line,
        "card_type": type_line.split("—")[0].strip(),
        "frame_type": frame_type,
        "archetype": _extract_mtg_subtype(type_line),
        "cost": mana_cost,
        "cmc": c.get("cmc") or 0,
        "atk": power_val,
        "def": tough_val,
        "stats": stats,
        "oracle_text": oracle,
        "set_name": c.get("set_name") or "",
        "rarity": (c.get("rarity") or "").capitalize(),
        "image_url": img_uris.get("small") or img_uris.get("normal"),
        "image_url_large": img_uris.get("normal") or img_uris.get("large") or img_uris.get("small"),
        "source_name": "Scryfall Live",
        "is_live": True,
        "colors": c.get("color_identity") or [],
        "deck_zone_hint": "commander" if is_cmd else "main",
        "is_unlimited_copies": is_basic,
        "banlist": {
            "commander": _map_scryfall_legality(leg.get("commander")),
            "standard": _map_scryfall_legality(leg.get("standard")),
            "modern": _map_scryfall_legality(leg.get("modern")),
            "pioneer": _map_scryfall_legality(leg.get("pioneer")),
        },
    }


def _normalize_pkmn_card(c: dict, detail: dict | None = None) -> dict:
    d = detail or {}
    cname = d.get("name") or c.get("name", "")
    category = d.get("category") or "Pokemon"
    types = d.get("types") or []
    hp_val = _parse_int(d.get("hp"))
    stage = d.get("stage")
    evolve_from = d.get("evolveFrom")
    reg_mark = d.get("regulationMark")
    legal = d.get("legal") or {}
    set_info = d.get("set") or {}
    base_img = d.get("image") or c.get("image")
    is_basic_energy = (
        ("energy" in category.lower() and "basic" in cname.lower())
        or ("basic" in cname.lower() and "energy" in cname.lower())
    )
    is_ace_spec = "ace spec" in (d.get("rarity") or "").lower() or "ace spec" in (d.get("effect") or "").lower()

    text_parts = []
    for ab in d.get("abilities") or []:
        text_parts.append(f"[{ab.get('type', 'Ability')}] {ab.get('name', '')}: {ab.get('effect', '')}")
    for atk in d.get("attacks") or []:
        dmg = f" ({atk.get('damage')})" if atk.get("damage") else ""
        text_parts.append(f"• {atk.get('name', '')}{dmg}: {atk.get('effect', '')}")
    if d.get("effect"):
        text_parts.append(d["effect"])

    type_line_parts = [p for p in [stage, category, " / ".join(types)] if p]
    frame_type = "spell" if category == "Trainer" else ("normal" if category == "Energy" else "effect")
    archetype = evolve_from or (cname.split()[0] if category == "Pokemon" else None)

    return {
        "id": str(c.get("id")),
        "system": "Pokémon TCG",
        "name": cname,
        "type_line": " • ".join(type_line_parts) if type_line_parts else "Pokémon TCG",
        "card_type": category,
        "frame_type": frame_type,
        "stage": stage,
        "regulation_mark": reg_mark,
        "hp": hp_val,
        "archetype": archetype,
        "cost": f"{hp_val} HP" if hp_val else category,
        "stats": f"{hp_val} HP" + (f" • Reg {reg_mark}" if reg_mark else "") if hp_val else category,
        "oracle_text": "\n".join(text_parts),
        "set_name": set_info.get("name") or (c.get("id") or "").split("-")[0].upper(),
        "rarity": d.get("rarity") or "Standard",
        "image_url": f"{base_img}/low.webp" if base_img else None,
        "image_url_large": f"{base_img}/high.webp" if base_img else None,
        "source_name": "TCGdex Live",
        "is_live": True,
        "colors": types,
        "deck_zone_hint": "main",
        "is_unlimited_copies": is_basic_energy,
        "is_ace_spec": is_ace_spec,
        "banlist": {
            "standard": "legal" if legal.get("standard", True) else "not_legal",
            "expanded": "legal" if legal.get("expanded", True) else "not_legal",
        },
    }


def _normalize_optcg_card(c: dict) -> dict:
    ctype = c.get("card_type") or "Character"
    raw_color = c.get("card_color") or ""
    colors = [tok.strip() for tok in raw_color.replace("/", " ").split() if tok.strip()]
    cost_val = _parse_int(c.get("card_cost"))
    power_val = _parse_int(c.get("card_power"))
    counter_val = _parse_int(c.get("counter_amount"))
    life_val = _parse_int(c.get("life"))
    sub_types = c.get("sub_types") or ""
    # Primary crew/trait for Related Cards
    primary_trait = None
    if sub_types:
        if "/" in sub_types:
            primary_trait = sub_types.split("/")[0].strip()
        else:
            words = sub_types.split()
            primary_trait = " ".join(words[:3]) if len(words) >= 2 else sub_types.strip()

    frame_map = {
        "Leader": "trap",
        "Character": "effect",
        "Event": "spell",
        "Stage": "ritual",
    }
    stats_bits = []
    if power_val is not None:
        stats_bits.append(f"{power_val} Power")
    if counter_val is not None:
        stats_bits.append(f"+{counter_val} Counter")
    if life_val is not None:
        stats_bits.append(f"Life {life_val}")

    return {
        "id": str(c.get("card_set_id") or c.get("card_image_id") or c.get("card_name")),
        "system": "One Piece Card Game",
        "name": c.get("card_name") or "",
        "type_line": f"{ctype} • {raw_color}" + (f" • {sub_types}" if sub_types else ""),
        "card_type": ctype,
        "frame_type": frame_map.get(ctype, "default"),
        "attribute": c.get("attribute"),
        "archetype": primary_trait,
        "cost": f"Cost {cost_val}" if cost_val is not None else (f"Life {life_val}" if life_val is not None else ctype),
        "cmc": cost_val or 0,
        "atk": power_val,
        "counter_amount": counter_val,
        "life": life_val,
        "stats": " • ".join(stats_bits),
        "oracle_text": c.get("card_text") or "",
        "set_name": c.get("set_name") or c.get("set_id") or "",
        "rarity": c.get("rarity") or "",
        "image_url": c.get("card_image"),
        "image_url_large": c.get("card_image"),
        "source_name": "OPTCG Live",
        "is_live": True,
        "colors": colors,
        "deck_zone_hint": "leader" if ctype.lower() == "leader" else "main",
        "banlist": {"constructed": "legal"},
    }


def _normalize_lorcana_card(c: dict) -> dict:
    ink = c.get("ink")
    inks = c.get("inks") or ([ink] if ink else [])
    leg = (c.get("legalities") or {}).get("core")
    digital_imgs = (c.get("image_uris") or {}).get("digital") or {}
    types = c.get("type") or []
    classifications = c.get("classifications") or []
    primary_type = types[0] if types else "Character"
    strength = _parse_int(c.get("strength"))
    willpower = _parse_int(c.get("willpower"))
    lore = _parse_int(c.get("lore"))
    cost_val = _parse_int(c.get("cost"))

    frame_map = {
        "Character": "effect",
        "Action": "spell",
        "Item": "synchro",
        "Location": "ritual",
    }
    stats_bits = []
    if strength is not None and willpower is not None:
        stats_bits.append(f"{strength} STR / {willpower} WIL")
    if lore is not None:
        stats_bits.append(f"{lore} Lore")

    return {
        "id": str(c.get("id")),
        "system": "Lorcana",
        "name": f"{c.get('name', '')}" + (f" — {c.get('version')}" if c.get("version") else ""),
        "type_line": " / ".join(types) + (f" • {' / '.join(classifications)}" if classifications else ""),
        "card_type": primary_type,
        "frame_type": frame_map.get(primary_type, "default"),
        "archetype": c.get("name") or (classifications[0] if classifications else None),
        "cost": f"{cost_val} Ink" if cost_val is not None else "",
        "cmc": cost_val or 0,
        "atk": strength,
        "def": willpower,
        "lore": lore,
        "stats": " • ".join(stats_bits),
        "oracle_text": c.get("text") or "",
        "set_name": (c.get("set") or {}).get("name", ""),
        "rarity": (c.get("rarity") or "").capitalize(),
        "image_url": digital_imgs.get("small") or digital_imgs.get("normal"),
        "image_url_large": digital_imgs.get("large") or digital_imgs.get("normal"),
        "source_name": "Lorcast Live",
        "is_live": True,
        "colors": inks,
        "is_inkable": bool(c.get("inkwell")),
        "deck_zone_hint": "main",
        "banlist": {"core": "banned" if leg == "banned" else "legal"},
    }


FAB_CLASSES = {
    "Generic", "Brute", "Guardian", "Illusionist", "Mechanologist", "Ninja",
    "Ranger", "Runeblade", "Warrior", "Wizard", "Assassin", "Bard", "Merchant",
    "Shapeshifter", "Adjudicator",
}


def _normalize_fab_card(c: dict) -> dict:
    types = c.get("types") or []
    is_hero = "Hero" in types
    fab_class = next((t for t in types if t in FAB_CLASSES), "Generic")
    card_type = next(
        (t for t in types if t in ("Hero", "Action", "Attack Reaction", "Defense Reaction", "Instant", "Equipment", "Weapon", "Resource", "Mentor")),
        types[-1] if types else "Action",
    )
    pitch_val = _parse_int(c.get("pitch"))
    cost_val = _parse_int(c.get("cost"))
    power_val = _parse_int(c.get("power"))
    def_val = _parse_int(c.get("defense"))
    hp_val = _parse_int(c.get("health"))
    color_val = c.get("color") or ({1: "Red", 2: "Yellow", 3: "Blue"}.get(pitch_val, ""))
    printings = c.get("printings") or []
    valid_imgs = [
        p.get("image_url")
        for p in printings
        if p.get("image_url")
        and "d2wlb52bya4y8z.cloudfront.net" not in p.get("image_url", "")
        and "/cardfaces/" not in p.get("image_url", "")
    ]
    img_url = (
        valid_imgs[0]
        if valid_imgs
        else next(
            (
                p.get("image_url")
                for p in printings
                if p.get("image_url") and "d2wlb52bya4y8z.cloudfront.net" not in p.get("image_url", "")
            ),
            None,
        )
    )
    rarity = next((p.get("rarity") for p in printings if p.get("rarity")), "")

    def _fab_status(legal_key: str, banned_key: str, ll_key: str) -> str:
        if c.get(banned_key) or c.get(ll_key):
            return "banned"
        if c.get(legal_key, True):
            return "legal"
        return "not_legal"

    frame_map = {
        "Hero": "trap",
        "Action": "effect",
        "Instant": "spell",
        "Equipment": "synchro",
        "Weapon": "link",
    }
    stats_bits = []
    if pitch_val is not None:
        stats_bits.append(f"Pitch {pitch_val}")
    if power_val is not None:
        stats_bits.append(f"{power_val} Power")
    if def_val is not None:
        stats_bits.append(f"{def_val} Def")
    if hp_val is not None:
        stats_bits.append(f"{hp_val} Life")

    return {
        "id": str(c.get("unique_id") or c.get("name")),
        "system": "Flesh and Blood",
        "name": c.get("name") or "",
        "type_line": c.get("type_text") or " ".join(types),
        "card_type": card_type,
        "frame_type": frame_map.get(card_type, "default"),
        "race": fab_class,
        "archetype": fab_class,
        "pitch": pitch_val,
        "cost": f"Cost {cost_val}" if cost_val is not None else card_type,
        "cmc": cost_val or 0,
        "atk": power_val,
        "def": def_val,
        "hp": hp_val,
        "stats": " • ".join(stats_bits),
        "oracle_text": c.get("functional_text_plain") or "",
        "set_name": (printings[0].get("set_id") if printings else "") or "",
        "rarity": rarity,
        "image_url": img_url,
        "image_url_large": img_url,
        "source_name": "Fab Cube Live",
        "is_live": True,
        "colors": [color_val] if color_val else [],
        "deck_zone_hint": "hero" if is_hero else "main",
        "banlist": {
            "cc": _fab_status("cc_legal", "cc_banned", "cc_living_legend"),
            "blitz": _fab_status("blitz_legal", "blitz_banned", "blitz_living_legend"),
        },
    }


def _normalize_swu_card(c: dict) -> dict:
    ctype = c.get("Type") or "Unit"
    hint = "leader" if ctype.lower() == "leader" else ("base" if ctype.lower() == "base" else "main")
    traits = c.get("Traits") or []
    arenas = c.get("Arenas") or []
    aspects = c.get("Aspects") or []
    cost_val = _parse_int(c.get("Cost"))
    power_val = _parse_int(c.get("Power"))
    hp_val = _parse_int(c.get("HP"))
    frame_map = {
        "Leader": "trap",
        "Base": "normal",
        "Unit": "effect",
        "Event": "spell",
        "Upgrade": "synchro",
    }
    return {
        "id": str(c.get("Set", "")) + "-" + str(c.get("Number", c.get("Name", ""))),
        "system": "Star Wars: Unlimited",
        "name": c.get("Name", "") + (f" — {c.get('Subtitle')}" if c.get("Subtitle") else ""),
        "type_line": f"{ctype}" + (f" • {' / '.join(traits)}" if traits else ""),
        "card_type": ctype,
        "frame_type": frame_map.get(ctype, "default"),
        "arena": arenas[0] if arenas else None,
        "archetype": traits[0] if traits else None,
        "cost": f"{cost_val} Resources" if cost_val is not None else ctype,
        "cmc": cost_val or 0,
        "atk": power_val,
        "hp": hp_val,
        "stats": f"{power_val} Power / {hp_val} HP" if hp_val is not None and power_val is not None else (f"{hp_val} HP" if hp_val is not None else ""),
        "oracle_text": c.get("FrontText") or "",
        "set_name": c.get("Set") or "",
        "rarity": c.get("Rarity") or "",
        "image_url": c.get("FrontArt"),
        "image_url_large": c.get("FrontArt"),
        "source_name": "SWU-DB Live",
        "is_live": True,
        "colors": aspects,
        "deck_zone_hint": hint,
        "banlist": {"premier": "legal", "twin_suns": "legal"},
    }


def live_search_tcg(
    system: str,
    query: str,
    limit: int = 36,
    filters: dict | None = None,
) -> tuple[list[dict], bool]:
    """Queries public keyless TCG APIs with rich per-game filters and returns (cards, succeeded_flag)."""
    filters = filters or {}
    has_filters = any(v not in (None, "", "all") for v in filters.values())
    if query and len(query) < 2 and not has_filters:
        return [], False

    headers = {
        "User-Agent": "GameTableSync/1.0 (https://gametablesync.com)",
        "Accept": "application/json",
    }
    try:
        if system == "Magic: The Gathering":
            q_parts = []
            if query:
                q_parts.append(query)
            if filters.get("card_type") and filters["card_type"] != "all":
                q_parts.append(f"t:{filters['card_type']}")
            if filters.get("archetype"):
                q_parts.append(f"t:{filters['archetype']}")
            if filters.get("color"):
                cval = str(filters["color"]).strip().upper()
                q_parts.append("id=c" if cval == "C" else f"id:{cval}")
            if filters.get("cost_min") and str(filters["cost_min"]).isdigit():
                q_parts.append(f"cmc>={filters['cost_min']}")
            if filters.get("cost_max") and str(filters["cost_max"]).isdigit():
                q_parts.append(f"cmc<={filters['cost_max']}")
            if filters.get("rarity") and filters["rarity"] != "all":
                q_parts.append(f"r:{str(filters['rarity']).lower()}")
            fmt = str(filters.get("format") or "commander").lower()
            ban_filter = str(filters.get("banlist_status") or "").lower()
            if ban_filter == "legal":
                q_parts.append(f"f:{fmt}")
            elif ban_filter == "banned":
                q_parts.append(f"banned:{fmt}")
            if not q_parts:
                q_parts.append(f"f:{fmt}")

            sort_map = {"name": "name", "cmc": "cmc", "new": "released", "popular": "edhrec"}
            order = sort_map.get(str(filters.get("sort") or "popular").lower(), "edhrec")
            res = requests.get(
                "https://api.scryfall.com/cards/search",
                params={"q": " ".join(q_parts), "order": order},
                headers=headers,
                timeout=4.0,
            )
            if res.status_code == 404:
                return [], True
            if res.status_code == 200:
                items = (res.json().get("data") or [])[:limit]
                return [_normalize_mtg_card(c) for c in items], True

        elif system == "Yu-Gi-Oh!":
            params: dict[str, str | int] = {"offset": 0}
            needs_post_filter = bool(
                filters.get("atk_max")
                or filters.get("def_max")
                or (filters.get("banlist_status") and filters.get("banlist_status") != "all")
                or filters.get("card_type") in ("monster", "extra")
            )
            params["num"] = min(120, max(limit, 80)) if needs_post_filter else min(60, max(limit, 36))

            if query:
                params["fname"] = query
            if filters.get("archetype"):
                params["archetype"] = str(filters["archetype"]).strip()
            if filters.get("attribute"):
                params["attribute"] = str(filters["attribute"]).strip().upper()
            if filters.get("race"):
                params["race"] = str(filters["race"]).strip()
            if filters.get("level"):
                params["level"] = str(filters["level"]).strip()

            card_type = str(filters.get("card_type") or "").strip()
            if card_type and card_type not in ("all", "monster", "extra"):
                params["type"] = card_type

            atk_min = str(filters.get("atk_min") or "").strip()
            atk_max = str(filters.get("atk_max") or "").strip()
            if atk_min.isdigit():
                params["atk"] = f"gte{atk_min}"
            elif atk_max.isdigit():
                params["atk"] = f"lte{atk_max}"

            def_min = str(filters.get("def_min") or "").strip()
            def_max = str(filters.get("def_max") or "").strip()
            if def_min.isdigit():
                params["def"] = f"gte{def_min}"
            elif def_max.isdigit():
                params["def"] = f"lte{def_max}"

            sort_val = str(filters.get("sort") or "").strip().lower()
            if sort_val in ("name", "atk", "def", "level", "new"):
                params["sort"] = sort_val
            elif not query and not has_filters:
                params["sort"] = "new"

            res = requests.get(
                "https://db.ygoprodeck.com/api/v7/cardinfo.php",
                params=params,
                headers=headers,
                timeout=4.0,
            )
            if res.status_code == 400:
                return [], True
            if res.status_code == 200:
                raw_items = res.json().get("data") or []
                out = [_normalize_ygo_card(c) for c in raw_items]

                if card_type == "monster":
                    out = [c for c in out if c.get("frame_type") not in ("spell", "trap")]
                elif card_type == "extra":
                    out = [c for c in out if c.get("deck_zone_hint") == "extra"]

                if atk_min.isdigit():
                    mn = int(atk_min)
                    out = [c for c in out if c.get("atk") is not None and c["atk"] >= mn]
                if atk_max.isdigit():
                    mx = int(atk_max)
                    out = [c for c in out if c.get("atk") is not None and c["atk"] <= mx]
                if def_min.isdigit():
                    mn = int(def_min)
                    out = [c for c in out if c.get("def") is not None and c["def"] >= mn]
                if def_max.isdigit():
                    mx = int(def_max)
                    out = [c for c in out if c.get("def") is not None and c["def"] <= mx]

                ban_filter = str(filters.get("banlist_status") or "").strip().lower()
                if ban_filter and ban_filter != "all":
                    fmt_key = str(filters.get("format") or "tcg").strip().lower()
                    if fmt_key not in ("tcg", "ocg"):
                        fmt_key = "tcg"
                    if ban_filter == "restricted":
                        out = [c for c in out if (c.get("banlist") or {}).get(fmt_key) in ("limited", "semi_limited")]
                    else:
                        out = [c for c in out if (c.get("banlist") or {}).get(fmt_key) == ban_filter]

                return out[:limit], True

        elif system == "Pokémon TCG":
            search_term = query or str(filters.get("archetype") or "").strip() or "ex"
            pkmn_params: dict[str, str] = {"name": search_term}
            if filters.get("card_type") and filters["card_type"] != "all":
                pkmn_params["category"] = str(filters["card_type"])
            if filters.get("color"):
                pkmn_params["types"] = str(filters["color"])
            if filters.get("stage"):
                pkmn_params["stage"] = str(filters["stage"])

            res = requests.get(
                "https://api.tcgdex.net/v2/en/cards",
                params=pkmn_params,
                headers=headers,
                timeout=4.0,
            )
            if res.status_code == 200 and isinstance(res.json(), list):
                # Prefer cards with images
                raw_hits = [c for c in res.json() if c.get("image")][: min(limit, 24)]
                with ThreadPoolExecutor(max_workers=8) as pool:
                    details = list(pool.map(lambda c: _fetch_pkmn_detail(str(c["id"]), headers), raw_hits))
                out = [_normalize_pkmn_card(c, d) for c, d in zip(raw_hits, details)]

                hp_min = str(filters.get("hp_min") or "").strip()
                hp_max = str(filters.get("hp_max") or "").strip()
                if hp_min.isdigit():
                    mn = int(hp_min)
                    out = [c for c in out if c.get("hp") is not None and c["hp"] >= mn]
                if hp_max.isdigit():
                    mx = int(hp_max)
                    out = [c for c in out if c.get("hp") is not None and c["hp"] <= mx]
                ban_filter = str(filters.get("banlist_status") or "").lower()
                if ban_filter == "legal":
                    fmt_key = str(filters.get("format") or "standard").lower()
                    out = [c for c in out if (c.get("banlist") or {}).get(fmt_key) == "legal"]
                if filters.get("sort") == "hp":
                    out.sort(key=lambda x: x.get("hp") or 0, reverse=True)
                elif filters.get("sort") == "name":
                    out.sort(key=lambda x: x.get("name", ""))
                return out[:limit], True

        elif system == "One Piece Card Game":
            raw_all = _get_optcg_cards(headers)
            if raw_all:
                out = [_normalize_optcg_card(c) for c in raw_all if c.get("card_image")]
                if query:
                    ql = query.lower()
                    out = [
                        c for c in out
                        if ql in c["name"].lower()
                        or ql in c.get("type_line", "").lower()
                        or ql in c.get("oracle_text", "").lower()
                    ]
                if filters.get("card_type") and filters["card_type"] != "all":
                    ct = str(filters["card_type"]).lower()
                    out = [c for c in out if (c.get("card_type") or "").lower() == ct]
                if filters.get("color"):
                    col = str(filters["color"]).lower()
                    out = [c for c in out if any(col == x.lower() for x in (c.get("colors") or []))]
                if filters.get("archetype"):
                    arch = str(filters["archetype"]).lower()
                    out = [c for c in out if arch in (c.get("type_line") or "").lower()]
                if filters.get("cost_min") and str(filters["cost_min"]).isdigit():
                    mn = int(filters["cost_min"])
                    out = [c for c in out if (c.get("cmc") or 0) >= mn]
                if filters.get("cost_max") and str(filters["cost_max"]).isdigit():
                    mx = int(filters["cost_max"])
                    out = [c for c in out if (c.get("cmc") or 0) <= mx]
                if filters.get("atk_min") and str(filters["atk_min"]).isdigit():
                    mn = int(filters["atk_min"])
                    out = [c for c in out if c.get("atk") is not None and c["atk"] >= mn]
                if filters.get("atk_max") and str(filters["atk_max"]).isdigit():
                    mx = int(filters["atk_max"])
                    out = [c for c in out if c.get("atk") is not None and c["atk"] <= mx]

                sort_val = str(filters.get("sort") or "").lower()
                if sort_val == "name":
                    out.sort(key=lambda x: x.get("name", ""))
                elif sort_val == "atk":
                    out.sort(key=lambda x: x.get("atk") or 0, reverse=True)
                elif sort_val == "cmc":
                    out.sort(key=lambda x: x.get("cmc") or 0)
                return out[:limit], True

        elif system == "Lorcana":
            q_parts = []
            if query:
                q_parts.append(query)
            if filters.get("archetype"):
                q_parts.append(str(filters["archetype"]))
            if filters.get("color"):
                q_parts.append(f"ink:{str(filters['color']).lower()}")
            if filters.get("card_type") and filters["card_type"] != "all":
                q_parts.append(f"type:{str(filters['card_type']).lower()}")
            if filters.get("cost_min") and str(filters["cost_min"]).isdigit():
                q_parts.append(f"cost>={filters['cost_min']}")
            if filters.get("cost_max") and str(filters["cost_max"]).isdigit():
                q_parts.append(f"cost<={filters['cost_max']}")
            if not q_parts:
                q_parts.append("set:1")

            res = requests.get(
                "https://api.lorcast.com/v0/cards/search",
                params={"q": " ".join(q_parts)},
                headers=headers,
                timeout=4.0,
            )
            if res.status_code == 200:
                raw_items = res.json().get("results") or []
                out = [_normalize_lorcana_card(c) for c in raw_items]
                inkable_f = str(filters.get("inkable") or "").lower()
                if inkable_f == "inkable":
                    out = [c for c in out if c.get("is_inkable")]
                elif inkable_f == "uninkable":
                    out = [c for c in out if not c.get("is_inkable")]
                if filters.get("lore_min") and str(filters["lore_min"]).isdigit():
                    mn = int(filters["lore_min"])
                    out = [c for c in out if (c.get("lore") or 0) >= mn]
                sort_val = str(filters.get("sort") or "").lower()
                if sort_val == "name":
                    out.sort(key=lambda x: x.get("name", ""))
                elif sort_val == "cmc":
                    out.sort(key=lambda x: x.get("cmc") or 0)
                elif sort_val == "lore":
                    out.sort(key=lambda x: x.get("lore") or 0, reverse=True)
                return out[:limit], True

        elif system == "Flesh and Blood":
            raw_all = _get_fab_cards(headers)
            if raw_all:
                out = [_normalize_fab_card(c) for c in raw_all]
                out = [c for c in out if c.get("image_url")]
                if query:
                    ql = query.lower()
                    out = [
                        c for c in out
                        if ql in c["name"].lower()
                        or ql in c.get("type_line", "").lower()
                        or ql in c.get("oracle_text", "").lower()
                    ]
                if filters.get("card_type") and filters["card_type"] != "all":
                    ct = str(filters["card_type"]).lower()
                    out = [c for c in out if (c.get("card_type") or "").lower() == ct]
                if filters.get("archetype"):
                    cls = str(filters["archetype"]).lower()
                    out = [c for c in out if (c.get("race") or "").lower() == cls or cls in (c.get("type_line") or "").lower()]
                if filters.get("pitch") and str(filters["pitch"]).isdigit():
                    p = int(filters["pitch"])
                    out = [c for c in out if c.get("pitch") == p]
                if filters.get("cost_min") and str(filters["cost_min"]).isdigit():
                    mn = int(filters["cost_min"])
                    out = [c for c in out if (c.get("cmc") or 0) >= mn]
                if filters.get("cost_max") and str(filters["cost_max"]).isdigit():
                    mx = int(filters["cost_max"])
                    out = [c for c in out if (c.get("cmc") or 0) <= mx]
                if filters.get("atk_min") and str(filters["atk_min"]).isdigit():
                    mn = int(filters["atk_min"])
                    out = [c for c in out if c.get("atk") is not None and c["atk"] >= mn]
                ban_filter = str(filters.get("banlist_status") or "").lower()
                if ban_filter and ban_filter != "all":
                    fmt_key = str(filters.get("format") or "cc").lower()
                    if fmt_key not in ("cc", "blitz"):
                        fmt_key = "cc"
                    out = [c for c in out if (c.get("banlist") or {}).get(fmt_key) == ban_filter]

                sort_val = str(filters.get("sort") or "").lower()
                if sort_val == "name":
                    out.sort(key=lambda x: x.get("name", ""))
                elif sort_val == "atk":
                    out.sort(key=lambda x: x.get("atk") or 0, reverse=True)
                elif sort_val == "cmc":
                    out.sort(key=lambda x: x.get("cmc") or 0)
                return out[:limit], True

        elif system == "Star Wars: Unlimited":
            q_parts = []
            if query:
                q_parts.append(query)
            if filters.get("card_type") and filters["card_type"] != "all":
                q_parts.append(f"type:{str(filters['card_type']).lower()}")
            if filters.get("color"):
                q_parts.append(f"aspect:{str(filters['color']).lower()}")
            if filters.get("arena") and filters["arena"] != "all":
                q_parts.append(f"arena:{str(filters['arena']).lower()}")
            if filters.get("archetype"):
                q_parts.append(f"trait:{str(filters['archetype']).lower()}")
            if filters.get("cost_min") and str(filters["cost_min"]).isdigit():
                q_parts.append(f"cost>={filters['cost_min']}")
            if filters.get("cost_max") and str(filters["cost_max"]).isdigit():
                q_parts.append(f"cost<={filters['cost_max']}")
            if not q_parts:
                q_parts.append("set:sor")

            res = requests.get(
                "https://api.swu-db.com/cards/search",
                params={"q": " ".join(q_parts)},
                headers=headers,
                timeout=4.0,
            )
            if res.status_code == 200:
                items = (res.json().get("data") or [])
                out = [_normalize_swu_card(c) for c in items]
                if filters.get("atk_min") and str(filters["atk_min"]).isdigit():
                    mn = int(filters["atk_min"])
                    out = [c for c in out if c.get("atk") is not None and c["atk"] >= mn]
                sort_val = str(filters.get("sort") or "").lower()
                if sort_val == "name":
                    out.sort(key=lambda x: x.get("name", ""))
                elif sort_val == "atk":
                    out.sort(key=lambda x: x.get("atk") or 0, reverse=True)
                elif sort_val == "cmc":
                    out.sort(key=lambda x: x.get("cmc") or 0)
                return out[:limit], True
    except Exception:
        return [], False
    return [], False
