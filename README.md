# What’s Next

During a Codex Voice call, ask “what’s next?” and get the next pinned chat to work through and complete.

This is Ethan SK’s own skill, published as he uses it. [Website](https://ethansk.github.io/whats-next/)

> **You:** What’s next?
>
> **Codex:** Salmon dinner talked you through cooking tonight’s salmon. Cooked, and your verdict’s saved with tonight’s settings. There’s nothing for you to review. Nine out of ten it’s done; just your yes. Can I unpin it?

_Adapted from one of Ethan’s calls. He said yes, and the chat was unpinned._

For “what’s next?”, the answer names one chat, gives its status, says what’s left for you, then the next step. For a finished chat, it also says how sure it is, then asks before unpinning.

## How It Picks

1. **Finished chats first.** A pinned chat created from Voice that’s completely done comes before anything else. Done includes your reviews and decisions, not just a final reply. A report, investigation or design you haven’t read stays “needs review”, however good the work is. Routine work you didn’t ask to check doesn’t wait on a review. A Voice call’s own chat counts once the call has ended, its open work has a new owner and it has no other job. In Ethan’s calls, Salmon dinner and his bug report came off after his yes. The What’s Next website was published and tested, but it stayed “needs review” because he hadn’t looked at it yet.
2. **Then the shortest whole path.** If nothing is finished, it picks the chat with the least left to do overall. A quick next step doesn’t make a chat close to done if building and testing still follow it. Codex once offered Ethan’s kitchen speaker replacement next, because his only effort was one choice. He corrected it: he wanted “the easiest to unpin, not the easiest to do”. Ordering and setting up a speaker still follow the pick.
3. **Recent activity breaks ties.** When two chats are close, the one with newer real activity goes first. Opening a chat or moving its pin doesn’t count. In the website’s example call, Salmon dinner goes before the bug report only because its simulated activity is newer; both need just a yes.

What you can say during a call:

- “What’s next?” picks one chat to finish or unpin.
- “What’s next to unpin?” lists every finished chat it’s at least nine out of ten sure about, then asks which ones to unpin. If none are ready, it says so.
- “What’s next after that?” steps back from what you’re on, without cancelling it.
- “Unpin [chat name]” unpins that chat; saying it is your yes. If the name could mean more than one chat, it checks which one you mean. If something important is clearly still open, it says “wait, this is still outstanding”, names it and waits for you.

> **You:** What’s next to unpin?
>
> **Codex:** Three chats are ready to unpin. Salmon dinner: cooked, and your verdict’s saved with tonight’s settings. Nine out of ten; just your yes. Floating controls bug report: submitted, with nothing else to do, and it’s routine, so there’s nothing to review. Nine out of ten; just your yes. Voice handoff call: the call ended, and its work moved to another chat. It’s on your other Mac. Nine out of ten; just your yes. Which ones should I unpin?
>
> **You:** Voice handoff call.
>
> **Codex:** Saying a chat’s name isn’t a yes, so nothing’s changed. Which ones should I unpin?

_A simulated list built from Ethan’s calls. He approved each of these chats on its own, and once answered a list by saying just a name, which Codex didn’t take as a yes._

The list is only a suggestion. You say exactly which chats to unpin, any of them or all of them; just naming a chat isn’t a yes. It rechecks each one right before unpinning it, then checks Pinned again before the next. Chats below nine out of ten are left off rather than padding the list, and the score never makes an unfinished chat count as finished. If it couldn’t reach one of your computers, it says which one and that the list only covers the others.

A doubt alone doesn’t stop an unpin you asked for. When you say something works, Codex takes your word for it, even if it couldn’t confirm that earlier. If you already unpinned a chat yourself, it says so instead of doing it again. Unpinning doesn’t cancel a chat’s work or archive it.

It never unpins a chat just because you asked what’s next. Typed questions, dictation and ended calls get a normal answer, because the skill only runs during a live Voice call.

## Install

Ask Codex:

```text
Install the skill from https://github.com/EthanSK/whats-next
```

Or clone it into your user skills folder:

```sh
git clone https://github.com/EthanSK/whats-next.git ~/.agents/skills/whats-next
```

If `~/.agents/skills/whats-next` already exists, keep it and check what’s in it before installing. Start a new chat if Codex doesn’t pick up the skill. The [Codex skills guide](https://developers.openai.com/codex/skills) has the current install locations.

## Not Ethan?

The skill is Ethan’s own setup: his name, his M1 and M4 Macs, Agent Bridge and his dated notes are all in it. Until you change it, your agent skips the parts that don’t apply to you.

To make it yours, say:

```text
Use $whats-next and automatically clean up for me
```

Your agent rewrites your installed copy to fit your setup, usually by cutting what only applies to Ethan. The safety checks stay: Voice only, finished chats first, and your yes before any unpin. It only edits the skill. It won’t unpin, delete or message chats, change other apps, or touch Ethan’s copy.

The steps it follows are in the [adaptation instructions](references/adaptation.md). The skill only reads them when you’re not Ethan.

## What It Needs

- Codex with Voice, plus tools that can list your pinned chats and read their history.
- A tool that unpins a single chat, for unpinning after your yes.
- For more than one computer, an existing connection that can read chats on each one. Without it, the skill tells you which computer it couldn’t check.
- Python 3.9 or later for the weekly update check. It only uses the standard library.
- Git, if you install and update with Git.

It’s a set of instructions for your agent. It isn’t an app, an MCP server, a Voice engine or a bridge, and it can’t add tools your Codex doesn’t have. The [skill](SKILL.md) and its [host integration](references/host-integration.md) reference have the full rules.

Ethan uses What’s Next with a companion, [Voice Mode Skill](https://ethansk.github.io/voice-mode-skill/). It sets his conversation preferences for a call: quick answers, repeats, interruptions and an explicit sign-off. It isn’t a Voice engine, and it’s optional, because the Voice checks What’s Next relies on are bundled in.

## Updates

When you use the skill, your agent checks this repository for a newer version about once a week. If there is one, it tells you what changed and asks before installing. It never writes over your edits, including an adapted copy; if an update can’t go in safely, it tells you instead. There’s no background process, so nothing is checked unless the skill is used. To stop the checks, tell your agent. The [update procedure](references/public-updates.md) has the details.

## Source and Privacy

Each version is generated from the copy Ethan uses and reviewed before it’s published. `export-manifest.json` records the hashes of what went in and what came out. Public history starts with this repository.

The session registry the skill keeps during a call stays on your computer. Don’t commit it here. The skill doesn’t upload your conversations.

## License

Source-available under [Ethan Source-Available No-Sale Terms 1.1](LICENSE), not an OSI-approved open-source license. You can use and modify it, including inside a business, and share copies for free with the license and notices included. You can’t sell it or charge for access to it. This summary isn’t the license; [LICENSE](LICENSE) has the terms and [LICENSING.md](LICENSING.md) says what they cover.
