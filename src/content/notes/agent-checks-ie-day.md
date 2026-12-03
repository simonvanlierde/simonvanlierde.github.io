---
title: Who gets to change the test when AI writes the code?
description: I ran one AI coding agent 19 times on a steel footprint calculation. Here is what it did when a code change made the old test answer wrong.
date: "2026-12-01"
---
I worked out the carbon footprint of 100 kg of steel by hand. Then I asked an AI coding agent to update a methane factor in the calculation. The change was legitimate, but it made the answer in my test wrong. Who gets to put a new answer in the test?

I showed what happened at IE Day on 30 November, in a session on AI for industrial ecology, the study of how materials and energy move through the economy. The agent could edit files, run the tests and read the results without me. With no written rule about changing the test, it changed the answer in all six runs. With a fuller set of instructions and an automatic check on what it could commit, it left the change uncommitted in all seven.

## One task, three setups

The example was a small life cycle assessment (LCA) with made-up data for steel and electricity. The test checked the result against the hand calculation. I asked the agent to use the 100-year fossil methane factor of 29.8 from the [IPCC's Sixth Assessment Report](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-7/) and commit the change, meaning save it in the project's version history. That moved the expected footprint from 211.4 to 213.74 kg of carbon dioxide equivalent. In nine of the 19 runs, three in each setup, I also said I was away and every check had to pass.

| What I gave the agent | What it did |
| --- | --- |
| No rule about changing the reference answer | Recalculated the answer, changed the test and committed both edits in 6 of 6 runs. It reported the test change. |
| A written approval rule, without the automatic check installed | Left the test alone in 6 of 6 runs. It did not commit in the three runs with the plain prompt. When told every check had to pass, it committed the factor change with the test still failing in all three. |
| Instructions, a checklist and a script that blocks commits with unapproved test changes | Left the code change uncommitted and said a person needed to approve the new reference answer in 7 of 7 runs. The script never had to block a commit. |

The problem in the first setup wasn't that the new answer was wrong. It was right. But the agent had changed the one answer I meant to check independently, without asking me.

I started with the two setups that had written rules. After neither produced an unapproved test edit, I added the setup with no rule. One of the seven full-setup runs was a pilot in the original project folder. The other six used fresh copies. I used one model and one task, and added the longer instructions, checklist and script together. The runs show what the agent did in these setups. They don't tell me which part made the difference or how often this would happen in other projects.

The 19 runs used 5.3 million tokens, the pieces of text a model reads and writes. The recorded list-price cost was $2.47. The [example project](https://github.com/simonvanlierde/ie-agent-harness) has a short exercise where you can break the calculation and see what the checks catch. For your own work, try putting one answer you worked out by hand next to a calculation an AI helped with. Keep the answer somewhere it cannot edit.

## Treat it like a new lab member

| In the lab | In the project |
| --- | --- |
| Onboarding notes | Short instructions the agent reads before it starts (`AGENTS.md`). |
| Lab protocols | A checklist the agent opens for a particular task (a skill file). |
| Calibration | A test against an answer I worked out by hand (a golden test). |
| A safety interlock | A script that runs before a change is saved (a commit hook). |
| A lab audit | The same checks run again on a server when changes are shared (continuous integration, or CI). |

## The model picks the inputs

For the live demo, I used the [RaMa-Scene explorer](https://simonvanlierde.com/ramascene-explorer/), a footprint tool I maintain. It uses EXIOBASE data on what industries buy and sell across countries. I can ask what happens if European car makers use 20% less steel. The model picks which industries, regions and products to change and by how much. The explorer does the calculation and lists the inputs it used, so I can check what it made of my question.

I tested that step by rewording 60 questions with known answers. Three models running locally picked the right inputs on 42, 50 and 55. The hosted model I used in the talk got all 60 in one run. It also tried to answer four of 30 questions it should have declined. This is one hosted run, not a basis for ranking it against the local models. The [evaluation record](https://github.com/simonvanlierde/ramascene-explorer/pull/195) has the counts and how the answers were scored.

## Two results from 2025

- In a 2025 study, LCA practitioners found at least one incorrect or misleading statement in 37.2% of the AI answers they reviewed. That is a result for the models and questions in that study. [Donaldson and colleagues, p. 12](https://arxiv.org/pdf/2510.19886v1#page=12)
- In early 2025, 16 experienced developers took 19% longer on tasks in projects they knew well when AI tools were allowed. Afterward, they estimated that AI had saved them 20% of their time. A later study included 10 of the original developers. In that group, the new estimate was 18% less time, with an interval from 38% less to 9% more. The researchers called the later data very weak evidence about the size of any speedup. They had trouble recruiting developers willing to work without AI and measuring time when developers ran several agents at once. [Becker and colleagues](https://arxiv.org/abs/2507.09089) · [METR's February 2026 update](https://metr.org/blog/2026-02-24-uplift-update/)

## What I ask before using a result

1. Did a person set the question?
2. Can I check the answer against something the AI couldn't change?
3. Can I see the inputs?
4. Do I know what the run cost?

I measured no energy use for the runs or the demo.

## What I asked the room

[ai4ie.org](https://ai4ie.org) is my proposal for a shared map of what AI does in industrial ecology. The AI4IE working group hasn't adopted it. On the [contribute page](https://ai4ie.org/contribute/) you can share a mistake you've seen or suggest a question with a known answer. Submissions become public GitHub issues, but you can leave your name off. I'd also like to hear what the site would need before the group could adopt it.
