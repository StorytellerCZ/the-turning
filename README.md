# The Turning: Shelter

A survival management game set in the *Struggle for Balance* universe. The Sun erupts, the crust of the Earth slides a quarter of the way round the globe, and the seas follow it. You prepare a shelter, get people through those days, and then keep them alive for five years while they become something new.

![A shelter under a hill, seen in cross-section](screenshot.jpg)

## Play

Download the repository and open `index.html` in a browser. There is nothing to install or build, and no network is needed. The game saves itself in the browser after every move.

It uses WebGL for the 3D picture. Without WebGL it still plays, with a plain grid of rooms.

| Key | Does |
|---|---|
| `1` to `4` | choose an answer |
| `n` | next season or month, or continue after an answer |
| `Esc` | close a room, skip a scene |

If the computer is slow or you prefer less motion, open `index.html#calm`.

## How a game goes

1. **Prepare.** You have five or six seasons. The Plan page lists what would go wrong if the Turning came today, worst first. Choose a line to see where to build or buy what is missing.
2. **Survive the Turning.** Send rescuers where they save the most lives.
3. **Run the shelter.** The Month page lists what needs attention. Assign work, set rations, decide about the doors, and go on to the next month.
4. **Leave.** The After page shows how ready you are for life outside.

Choose any number at the top of the screen to read what it means. The question mark beside the numbers opens the whole guide.

## Where and who

You choose one of seven places and one of three players: a **government** with a budget and decrees, an **organization** that sells places and answers to a board, or an **individual** with a household of named people.

A place's difficulty follows from two facts: what the water does there, and how far the land travels.

| Place | Water | Land travels | Difficulty |
|---|---|---|---|
| Southern Alps, New Zealand | reaches the valley | 7,000 km | Gentle |
| Swiss Alps, Switzerland | reaches the valley | 7,300 km | Gentle |
| Hida Mountains, Japan | reaches the valley | 8,000 km | Fair |
| Rocky Mountains, North America | never comes | 9,800 km | Fair |
| Edge of the Tibetan Plateau, China | never comes | 10,000 km | Fair |
| Hills above the Angara, Siberia | reaches the valley | 9,900 km | Hard |
| Hills above Lipno, Bohemia | goes over the hill | 7,700 km | Very hard |

How far the sea comes follows a [crustal displacement simulation by polewanderer](https://x.com/polewanderer/status/2138068598673572019). The flood at the Angara is Lake Baikal leaving its bed, which the simulation does not show.

## How the shelters are laid out

People come in through the gate on the slope and go down from there. Every place has its own plan, loosely after a real one:

| Place | After | What you see |
|---|---|---|
| Hills above Lipno | [Bouda](https://cs.wikipedia.org/wiki/Bouda_(dělostřelecká_tvrz)) and [Hanička](https://cs.wikipedia.org/wiki/Dělostřelecká_tvrz_Hanička), Czechoslovak artillery forts from the 1930s | an entrance block, a stepped incline with a cable wagon, a main gallery, a shaft with stairs and a lift, a block on the hill |
| Swiss Alps | [Sasso da Pigna](https://de.wikipedia.org/wiki/Sasso_da_Pigna), a Swiss fort under the Gotthard | a hidden gate in the rock, an incline with an ammunition cable car, galleries |
| Southern Alps | [Manapōuri](https://en.wikipedia.org/wiki/Manapōuri_Power_Station), an underground power station | a road tunnel down to the halls, a steel pipe with falling water |
| Hida Mountains | the Kamioka mine and its observatories | a level tunnel into the mountain, halls below it |
| Rocky Mountains | [Cheyenne Mountain](https://en.wikipedia.org/wiki/Cheyenne_Mountain_Complex) | a tunnel right through, steel doors, floors on springs |
| Edge of the Tibetan Plateau | [Plant 816](https://en.wikipedia.org/wiki/816_Nuclear_Military_Plant) | one tall cavern with floors on both sides |
| Hills above the Angara | no single mine | a timbered adit, a winding shaft and its tower |

A household digs under its own house. `PLANS` in `scene.js` holds all of this in one line for each place.

## Water, air, and what is left at the end

If the gate is broken when the water arrives, you have half an hour to decide: bring down your own entrance tunnel, brace the inner door, send people out to weld, or give up the lower levels. Where the sea goes over the hill, water inside usually ends the game.

Air comes in through the gate and through the air shaft. When both are blocked there are only days left, and every way of digging costs air. An escape shaft and a store of oxygen and lime, both bought before the Turning, make that much easier.

Seed, books, machines and weapons decide what chance people have outside. Without a vault, damp and flood spoil them. The last screen and the save say how good that chance is.

## Files

| File | Holds |
|---|---|
| `world.js` | places, players, rooms for households, and how difficulty is worked out |
| `sim.js` | the rules. No page code, all state is plain JSON, and the random numbers are seeded |
| `events.js`, `events2.js` | every decision in the game. The format is explained at the top of `events.js` |
| `scene.js` | the 3D picture. It only reads the game state |
| `icons.js` | the icons, one drawing for one thing |
| `pictures.js`, `pictures/` | the painted pictures, and which one stands beside which event |
| `rooms.js`, `landscape.js` | painted rooms, passages, mountains, houses and trees for the 3D picture, stored as data because a page opened from disk may not give picture files to WebGL |
| `index.html` | the interface |
| `test.js`, `balance.js` | checks, see below |

A game runs through four phases, kept in `S.phase`: `prep` (one turn per season), `turning` (four steps), `survive` (one turn per month, sixty at most) and `end`. The page calls a function in `sim.js`, that function changes the state `S`, and the page draws it again. `endMonth` is where a month is worked out: food, water, power, repairs, health, hope and trust, then aftershocks, then the next event. It also notes in `S.why` what moved health, hope and trust, which is what the player reads as the reasons.

## Change it

With [Node.js](https://nodejs.org) installed, run both checks after a change:

```sh
node test.js      # plays whole games everywhere and checks that the rules hold
node balance.js   # plays careful and careless games as each of the three players, and checks that every step in difficulty is really harder
```

To move a place up or down in difficulty, change its `water` (0 never comes, 1 reaches the valley, 2 goes over the hill) or its coordinates in `world.js`. Everything else follows.

To add an event, copy one in `events2.js`, give it a new id, and add that id to a picture in `pictures.js`. `when` says in which state it may appear, `fit` who may be picked for it, and `still` drops an event that was planned earlier and no longer makes sense. `node test.js` then tries every one of its answers.

## The save at the end

At the end of a game you can copy its result as JSON. It is meant as the starting point of a later game about rebuilding. `exportSave` in `sim.js` writes it, and `format` and `version` say what to expect. Shortened:

```json
{
  "format": "sfb-turning-shelter", "version": 2, "seed": 7,
  "site": { "id": "rock", "name": "Rocky Mountains", "land": "North America" },
  "founder": { "role": "one", "name": "the Callahan place", "scale": "household" },
  "emerged": { "month": 60, "date": "June 2041", "early": false, "counted": "June 2041" },
  "population": { "total": 14, "engineers": 3, "farmers": 1, "children": 2, "died": 4, "born": 0, "named": [] },
  "stock": { "rations": 232, "seed": 74, "medicine": 138, "parts": 287, "fuel": 254, "books": 80, "machines": 45, "weapons": 3 },
  "prospects": { "overall": 71, "food": 100, "seed": 93, "knowledge": 100, "books": 100, "machines": 75, "weapons": 100 },
  "society": { "name": "the Family", "knowledge": 100, "hope": 78, "trust": 76, "cruelty": 0,
    "character": { "rule": -28, "doors": 9, "faith": 1, "bond": 71 }, "customs": [] },
  "relations": { "neighbours": 93, "court": -4 },
  "home": "town", "choices": ["dog", "nogun"], "upgrades": ["drain", "shield", "radio"],
  "shelter": [{ "type": "gate", "condition": 100 }], "chronicle": []
}
```

People who leave early still have to live through the rest of the five years. `emerged.month` is when they left, and `emerged.counted` is the date the numbers are for. `named` is there for households only. `prospects` goes from 0 to 100, where 100 is enough to start again with.

## Made with AI

The *Struggle for Balance* universe is by Jan Dvorak, who also directed the game and decided how it plays. AI did much of the work on the game itself:

- **Pictures:** all the paintings in the game were generated with AI, by OpenAI's GPT-6.3 Astra.
- **Text:** the events and descriptions were drafted by Anthropic's Claude and rewritten by Astra.
- **Code:** written by Claude.

## License

The code is [MIT](LICENSE). The story text and the pictures are © 2026 Jan Dvorak, all rights reserved. [COPYRIGHT.md](COPYRIGHT.md) says what that means for a fork: take the code, bring your own story. The work of others is listed in [THIRD-PARTY.md](THIRD-PARTY.md).
