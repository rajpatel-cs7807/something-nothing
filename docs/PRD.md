# PRD: Something Nothing

> Status: **Draft**. The goals and constraints are set. The content and sections will be
> filled in once the creator shares them.

## 1. Purpose

A one-of-a-kind website made for one person: the creator's best friend. It should make her
laugh, surprise her, and leave her feeling a little special (and maybe blushing a bit).

## 2. Audience

- **Primary user:** the recipient (19). She will most likely open it on her **phone** first.
- **Secondary:** the creator, for showing it off and making updates.

## 3. Goals

| # | Goal | How we know it worked |
|---|------|------------------------|
| G1 | Delight: feels fun, personal and surprising | She smiles, laughs and texts back about it |
| G2 | Interactive: there are things to click, drag and discover | Every section has at least one interaction |
| G3 | 3D and smooth | Stays near 60 fps on a mid-range phone, no jank while scrolling |
| G4 | Personal tone | Jokes, teasing and light flirting, all within the rules in CONTEXT.md |

## 4. Non-goals

- No accounts, login or user data collection.
- No CMS or admin panel.
- No CI/CD pipeline.

## 5. Constraints

- Name rules and tone limits: see [CONTEXT.md](CONTEXT.md#hard-rules-do-not-break).
- Mobile first. The 3D must scale down gracefully on weaker devices.
- Load fast: show something within ~2s, and stream the heavier 3D assets in after that.
- Static hosting only (for now).

## 6. Experience outline

_To be defined with the creator._ Placeholder ideas:

- **Intro:** a mysterious "nothing" screen that turns into "something" when she interacts.
- **Interactive 3D moments:** objects to play with, hidden easter eggs.
- **Fun bits:** a mini game or quiz, teasing messages.
- **Ending:** a short, sweet note (lightly signed "Sisis").

## 7. Success criteria for v1

- [ ] Works on mobile Chrome and Safari, and on desktop
- [ ] Every section has an interaction
- [ ] No mention of the creator's real name anywhere
- [ ] Smooth on a mid-range phone
