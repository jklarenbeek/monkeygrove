# De zeven lichten · Begrijpend lezen van sommen

[Play Monkey Grove](https://jklarenbeek.github.io/monkeygrove/) · [Game guide](../README.md)

A fogbound festival boat needs seven harbour lights. Open **Kaart → Groep 6–8**
on the island. You can also visit from Dot’s ferry or **Dorpen → 🧭 6–8**.
Choose any of the seven neighbours. Completing one job for each neighbour
brings the boat home. Help counts towards a light and the five bananas
just as much as an independent answer.

## What a child does

Try **Groep 8 → Basis → Restaurantchef**. In the first story 75% of
120 guests want three slices each. One pizza has eight slices and costs
€4.50. Olli has €160. Is it enough?

1. **Understand the question.** Read the story as a whole or highlight a
   sentence at a time. A matching local device voice can read it aloud.
   Choose what the question asks about. Other stories include irrelevant
   details, such as stones in a story about feathers.
2. **Choose a method.** Distinguish the guests who want pizza from the
   number of slices, pizzas and euros. Start with 75% of 120.
3. **Calculate.** 90 guests need 270 slices. 33 pizzas supply only 264
   slices. Olli needs 34 whole pizzas, costing €153. Enter the numbers
   on the keypad. Either a comma or a point works for decimal input.
4. **Check the meaning.** Olli has €7 left, so the order fits. The
   **Extra** version asks how many slices must sell at €1 to cover the
   pizzas and an €18 stall. That changes the calculation to €153 + €18,
   so Olli needs to sell 171 slices.

A child can answer without typing or spelling a sentence. A hint or
correction marks the relevant step as assisted. Highlighting text and
listening are always available without changing that record. Local
JarenJS transitions and TangleAI ranking help Mimi choose among authored
clues. After repeated errors the child can see a worked step. The game
keeps the unfinished step and support history locally per explorer.
It does not send responses to a tutor service.

## An end-of-year game for groep 8

**Kaart → Operatie Plons** is independent of the book’s group selector.
The two rafts give a reason to translate the words into a pair of numbers.
In the finale, for instance, there are eight bikes and tricycles with
21 wheels altogether. First imagine all eight as bikes. Each extra wheel
stands for one tricycle. A player must still work out how to put both
friends on their numbers at once.

Each first clear earns a photo. Opening a hint marks the first attempt
as assisted even across a reload. Listening to a local voice and undoing
a hop are free. The lightning bolt compares the route with the shortest
possible one. It says nothing about the child’s level in maths.

## What the two routes practise

Dutch primary maths uses [1F and 1S](https://www.rijksoverheid.nl/themas/onderwijs/basisvaardigheden/referentieniveaus-taal-en-rekenen).
The activities draw on [SLO’s worked examples](https://www.slo.nl/publicaties/%404245/concretisering-3/)
and the [four domains in appendix 3](https://www.slo.nl/publish/pages/16640/rekenen-wiskunde-in-het-primair-onderwijs-domeinbeschrijving-2020.pdf#page=52).
These are routes towards the end of primary school. The group settings
are game progressions. They do not assign a national standard to a child.

| Domain | Basis · practice towards 1F | Extra · practice towards 1S |
|---|---|---|
| Getallen | Use fractions of quantities, place value, estimates and money. | Combine fractions and decimals, handle a change across zero, check an estimate against a calculator or recover costs in several steps. |
| Verhoudingen | Scale a recipe and find discounts or shares. | Work back to the original price, compare percentages of different totals and explain rounding when splitting costs. |
| Meten en meetkunde | Convert units, find area and perimeter, and read a route or timetable. | Account for a gap or pond, scale lengths and areas differently, use volume and capacity, or interpret a net with a missing face. |
| Verbanden | Read tables and rainfall charts, continue a pattern or recover a missing value. | Test a claim using a table or pie chart, reconstruct a missing bar from a mean and use it in another calculation. |

## Seven neighbours, three groups

Each of the 42 combinations of job, group and level has a second story.
The stories alternate on completing the same route, with changing numbers.
A new level can revisit a situation with a different calculation.

| Adventure | Groep 6 | Groep 7 | Groep 8 | Return visit |
|---|---|---|---|---|
| Eilandarchitect | Garden area and fencing | Map scale and fence costs | Extra grass after enlarging a square | Fold a cube lantern and measure its paper in square centimetres |
| Handelsreis | Exchange shells and buy whole sails | Discount, transport and profit | Reverse a price rise and test the effect of a discount | Split a port fee fairly down to the cent |
| Dorpshotel | Read bookings and available rooms | Travel time and check-in | Missing count from an average and capacity | Read a pie chart and arrange taxis |
| Restaurantchef | Fractions of bags and grams left | Scale a recipe and allow for stock | Festival pizzas, budget and stall costs | Mix drinks and fill cups |
| Weerstation | Compare rainfall measurements | Temperature differences across zero | Complete a rain chart from its mean, then calculate water collected | Use speed and time to track a rain shower |
| Speurbureau | Find a shortage and ignore a distraction | Check an entry against a pattern | Compare votes in groups of different sizes | Recover two quantities from their sum and difference |
| Bruggenbouw | Metres, centimetres and planks left | Pier volume in cubic decimetres and litres | Measure a route and reuse cut sections | Spot a factor-of-ten error in a quote |

## Reading the parent report

**Op maat** uses the last outcome for that job and group. Independent
work leads to Extra. Following help, the next automatic choice is Basis.
A strong upper placement can start a new job on Extra. Tap **Op maat**
to set **Basis** or **Extra** manually. Changing practice groups after
registration leaves the school group unchanged.

In the parent view, expand **Voortgang en instellingen → Expedities**
(**Progress and settings → Expeditions**).
A cell showing **2 / 3** means two independent completions in three
finished attempts. A dash means no completed story in that cell.
Each completed story contributes to one main domain. Expand the details
for help with understanding, planning, calculation or explanation.
A correction can also mean a mistap. The report cannot diagnose a reading
difficulty or certify 1F or 1S. The activities sample the four domains
and have not been independently validated for complete syllabus coverage.

## How to verify

[Scenario tests](../tests/expeditions.test.mjs) check both languages,
all group and level combinations, answer formats, reference calculations,
bookmarks, placement and regular story selection. The [mobile test](../scripts/expeditions-phone.mjs)
plays through the seven lights and the [layout audit](../scripts/expeditions-layout.mjs)
checks both languages. These checks do not measure transfer to unfamiliar
schoolwork. To check that separately, ask the child to explain why Olli
needs to round up, then try changing the number of guests on paper.
