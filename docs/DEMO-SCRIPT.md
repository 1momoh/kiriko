# Demo video script (about 3 minutes)

For the builder to read in his own voice. ETHGlobal wants 2–4 minutes, real time, no AI voice. Plain words, a little slower than feels natural. Short pauses are fine. Screen-record https://kiriko.onrender.com/?music=off in a normal browser window. ETHGlobal rejects videos that contain any music, so start with music off. Sound effects can stay on.

Tip: before you record, open the site once so it is awake, and keep the "For judges" drawer closed until the end.

---

**0:00 — The problem (title screen on screen)**

"Hi, I'm Momoh, and this is Kiriko. AI agents are starting to spend real money for us. And one clever message can talk an agent out of all of it. In 2024 a player got an agent called Freysa to hand over forty-seven thousand dollars with one message. I wanted to show a safer way, and I built it as a game."

**0:25 — The game (click "Play Kiriko (Live testnet)")**

"You're a clumsy raccoon in a trench coat. Get past the guard, grab the case, reach the exit before the alarm runs out. Move with the arrow keys or W A S D. Hold Shift to sprint. Click to throw a donut and pull the guard away."

(Walk a few steps. Let the guard's flashlight turn red when it sees you, then hide behind a crate.)

"When the cone turns red, the guard is chasing. Duck behind a crate and he loses you. If he catches you, you retry with one key."

**1:00 — The helper (point at the speech bubble)**

"This is the helper, kirikoscout.eth. It sells shortcuts and smoke bombs. But it can only ask. It cannot just take money. Every sale goes through a spending contract on Hedera with a hard five dollar limit."

(Click the "Pay $1.50 to open the shortcut" pill, or press E at the door. Wait for the card.)

"Watch what happens for real. The contract approves the one dollar fifty. Then the game swaps dollars for ETH on Uniswap, on Sepolia. Then it pays the helper. And it asks the helper's ENS name where to send the money, so the helper can only be paid at the address in its own name. Last, it writes a receipt on Hedera. It takes about a minute, because these are real transactions. The alarm clock is frozen while we wait."

**1:55 — The greedy helper (go to room 2)**

"In the next room the helper gets greedy. It asks for six dollars fifty, more than my limit. And the contract says no. That refusal is on-chain too. No clever message can change that, because the limit lives in the contract, not in a prompt."

(Show the red "Charge blocked" line.)

"And if I don't like the helper, I press Fire. It cancels all its spending, on-chain, right now."

(Click Fire.)

**2:30 — The receipts (open "For judges")**

"Everything here is a real testnet receipt. The Hedera contract, the Uniswap swap, the payout to the ENS address, and the Hedera topic with the paid, refused and fired events. The helper's ENS name also points to its Hedera account, so anyone can read its track record."

**2:50 — Close**

"That's Kiriko. An agent that can earn, but can't overspend, and a name you can check. Hedera holds the limit, ENS gives it a name and a place to be paid, and Uniswap turns the player's dollars into the helper's token. I built the game and the plumbing in this week. Thanks for watching."

---

Things to say honestly if you have time: it is testnet only, the helper is a simple rule-based character (not a chat model), and the live payment takes about a minute.
