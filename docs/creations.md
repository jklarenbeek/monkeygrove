# Sharing a creation

Monkey Grove saves favourite outfits locally on the active explorer. The game
has no online wardrobe, player search, public sharing or chat. The same small
description could let another game client or a helper show an outfit.

## Look version 1

The [look codec](../src/dress/look.js) writes this JSON for Chef Flip.

```json
{"v":1,"kind":"look","parts":{"creature":"piglet","fur":"classic","hat":"stack","face":"moustache","coat":"mariner","back":null,"scarf":null,"paint":null,"trail":null}}
```

Every field is required. Each selected part is a stable string ID from
the [local catalogue](../src/dress/catalog.js). Empty optional slots use
`null`. The creature and fur are mandatory. Only monkey and Mimi can
wear a coloured fur, and the original shop hats fit the monkey. Keep IDs
stable when changing names, tab order, art or prices. The catalogue
translates the four legacy colour bits to IDs. Both slots can use the
same dye.

`encodeLook` orders the fields. `decodeLook` accepts a string of at most
320 characters and returns validated parts or `null`. Unknown versions,
extra properties, unknown IDs, incompatible combinations and invalid
types fail as a whole. A failed favourite can be skipped. A remote
renderer could keep the last valid look or use the starter character.
Never spread a message into a profile. No names, profile identifiers,
ages, location, arithmetic history, balances, prices, URLs, meshes or
free text belong in this description.

## Local ownership

The live draft stays in the room. A heart records up to six complete
owned looks as canonical strings under `profile.outfits`. Loading them
rechecks the catalogue and this explorer’s ownership. A visitor showing
a costume would give another player no rights to it.

The wearer explicitly chooses **Buy & wear**. The game checks the active
explorer, recomputes the price using owned shop items, dyes and
`owned.costumes`, then checks the balance and the displayed price. A
single save commits the wallet, inventory, avatar and colours together.
A stale or failed write rolls those changes back. Previews and random
combinations cannot spend. Offline local storage belongs to this device.

## Possible multiplayer use

A future room service could carry a validated creation inside a separate
message containing a temporary room participant reference and a revision.
A joining client would get one snapshot. On an outfit change, replace the
snapshot only if the revision is newer. Moving around sends no copy of
the wardrobe. Give a helper permission to display or suggest a look
through the same interface. Choosing to wear or buy it stays with the
player. Send only the appearance the player chose to show.

The service would need to validate size before parsing, check the
participant's room access and verify ownership against its own inventory
before publishing an equipped appearance. The local save in this edition
cannot prove ownership to a paid service. A purchase would need its own
authoritative transaction with a unique request ID and a repeatable
result on retry. Online access, retention and parental controls require
their own design before connecting children.

| Future kind | Proposed parts | Local rendering rule |
|---|---|---|
| `building` | Model ID, roof ID, colour ID and bounded decoration slots | Assemble approved blocks. Plot ownership and position stay with the world. |
| `dish` | Recipe ID, portion size and a bounded list of topping IDs | Draw the item. Serving an order and earning bananas require a separate game action. |

Each kind would have its own versioned list of fields, rules, size limit,
renderer and tests. The current decoder only accepts `look`. The
[wardrobe tests](../tests/dress.test.mjs) cover invalid input, exact
balance, duplicate purchases, old saves and geometry.
